import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import { ok, type Result } from '../../../shared/result';
import type { Member } from '../../membership/entities/member.entity';
import type { MemberSituationRecord } from '../../membership/entities/member-situation-record.entity';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { IMemberSituationRecordRepository } from '../../membership/repositories/member-situation-record.repository';
import { HISTORICAL_BOARD_TERMS_VL6 } from '../../governance/lib/historical-board-terms-vl6';
import { normalizeBiographyName } from '../lib/public-biography-rules';

export interface HistoricalVenerableMembersDeps {
  memberRepository: IMemberRepository;
  situationRecordRepository: IMemberSituationRecordRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

export interface HistoricalVenerableRow {
  nomeCompleto: string;
  gestoes: string[];
  situacao: 'tem_cadastro' | 'sem_cadastro' | 'parecido';
  /** Nome já cadastrado que pode ser a mesma pessoa. */
  parecidoCom: string | null;
}

/** Veneráveis da nominata histórica, com e sem cadastro no Portal. */
export function historicalVenerables(): Array<{ nomeCompleto: string; gestoes: string[] }> {
  const porNome = new Map<string, { nomeCompleto: string; gestoes: string[] }>();
  for (const term of HISTORICAL_BOARD_TERMS_VL6) {
    for (const segment of term.segments) {
      if (segment.cargo !== 'veneravel_mestre') continue;
      const chave = normalizeBiographyName(segment.nomeCompleto);
      const atual = porNome.get(chave) ?? { nomeCompleto: segment.nomeCompleto, gestoes: [] };
      if (!atual.gestoes.includes(term.nome)) atual.gestoes.push(term.nome);
      porNome.set(chave, atual);
    }
  }
  return [...porNome.values()];
}

async function listAllMembers(repo: IMemberRepository, tenantId: string): Promise<Member[]> {
  const todos: Member[] = [];
  let cursor: string | undefined;
  for (let pagina = 0; pagina < 40; pagina++) {
    const page = await repo.search({ tenantId }, { limit: 200, cursor });
    todos.push(...page.items);
    if (!page.hasMore || !page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return todos;
}

function distancia(a: string, b: string): number {
  const linha = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let anterior = linha[0]!;
    linha[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const guardado = linha[j]!;
      linha[j] = Math.min(
        linha[j]! + 1,
        linha[j - 1]! + 1,
        anterior + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      anterior = guardado;
    }
  }
  return linha[b.length]!;
}

/** Mesmo primeiro nome e sobrenome final igual ou quase igual (Vitório, Vittorio). */
function parecidos(a: string, b: string): boolean {
  const pa = normalizeBiographyName(a).split(' ').filter(Boolean);
  const pb = normalizeBiographyName(b).split(' ').filter(Boolean);
  if (pa.length < 2 || pb.length < 2 || pa[0] !== pb[0]) return false;
  const ua = pa[pa.length - 1]!;
  const ub = pb[pb.length - 1]!;
  if (distancia(ua, ub) <= 2) return true;
  // Sobrenomes do meio em comum também contam (ex.: falta o último nome).
  return pa.slice(1).some((parte) => parte.length > 3 && pb.slice(1).includes(parte));
}

async function classify(
  deps: HistoricalVenerableMembersDeps,
  tenantId: string,
): Promise<HistoricalVenerableRow[]> {
  const membros = await listAllMembers(deps.memberRepository, tenantId);
  const porNome = new Set(membros.map((m) => normalizeBiographyName(m.nomeCompleto)));
  return historicalVenerables().map(({ nomeCompleto, gestoes }) => {
    if (porNome.has(normalizeBiographyName(nomeCompleto))) {
      return { nomeCompleto, gestoes, situacao: 'tem_cadastro' as const, parecidoCom: null };
    }
    const parecido = membros.find((m) => parecidos(m.nomeCompleto, nomeCompleto));
    return {
      nomeCompleto,
      gestoes,
      situacao: parecido ? ('parecido' as const) : ('sem_cadastro' as const),
      parecidoCom: parecido?.nomeCompleto ?? null,
    };
  });
}

/** Lista quem teve Gestão e ainda não tem cadastro no Portal. */
export class ListHistoricalVenerableMembersUseCase {
  constructor(private readonly deps: HistoricalVenerableMembersDeps) {}

  async execute(ctx: AuthContext): Promise<Result<HistoricalVenerableRow[]>> {
    requirePermission(ctx, 'member:create');
    return ok(await classify(this.deps, ctx.tenantId));
  }
}

/**
 * Cria um cadastro só com o nome para cada Venerável da nominata sem
 * cadastro (Luís, 20/12/2026: "sem nenhum outro dado. Depois,
 * preenchemos"). Nome parecido com um cadastro existente não é criado:
 * fica para a Administração conferir. Segue o padrão já usado na
 * importação da nominata: grau Mestre, situação a revisar na observação.
 * Rodar de novo não duplica.
 */
export class CreateHistoricalVenerableMembersUseCase {
  constructor(private readonly deps: HistoricalVenerableMembersDeps) {}

  async execute(ctx: AuthContext): Promise<Result<{ criados: string[] }>> {
    requirePermission(ctx, 'member:create');
    const linhas = (await classify(this.deps, ctx.tenantId)).filter(
      (linha) => linha.situacao === 'sem_cadastro',
    );
    const now = this.deps.clock.now();
    const criados: string[] = [];
    for (const linha of linhas) {
      const member: Member = {
        id: this.deps.idGenerator.next(),
        tenantId: ctx.tenantId,
        userId: null,
        nomeCompleto: linha.nomeCompleto,
        fotoUrl: null,
        email: null,
        telefone: null,
        whatsapp: null,
        endereco: null,
        dataNascimento: null,
        dataIniciacao: null,
        dataElevacao: null,
        dataExaltacao: null,
        cim: null,
        grau: 'mestre',
        cargoAtualId: null,
        situacao: 'ativo',
        dataFalecimento: null,
        mensagemHomenagem: null,
        lojaId: ctx.tenantId,
        potencia: 'GLEG',
        profissao: null,
        empresa: null,
        estadoCivil: null,
        conjugeNome: null,
        conjugeDataNascimento: null,
        conjugeAniversarioDia: null,
        conjugeAniversarioMes: null,
        filhos: [],
        biografia: null,
        redesSociais: { instagram: null, facebook: null, linkedin: null },
        observacoes: `Cadastro mínimo de Ex-Venerável (Gestão ${linha.gestoes.join(', ')}), criado para a biografia pública. Revisar dados e situação.`,
        autorizaDivulgacaoExterna: false,
        createdAt: now,
        updatedAt: now,
        createdBy: ctx.uid,
        updatedBy: ctx.uid,
        deletedAt: null,
        status: 'active',
        ativo: true,
      };
      await this.deps.memberRepository.create(member);
      const record: MemberSituationRecord = {
        id: this.deps.idGenerator.next(),
        tenantId: ctx.tenantId,
        memberId: member.id,
        situacao: 'ativo',
        motivo: 'outro',
        motivoOutroDescricao: 'Cadastro mínimo de Ex-Venerável, situação a confirmar.',
        dataInicio: now,
        dataFim: null,
        lojaId: member.lojaId,
        potencia: member.potencia,
        documentoNumero: null,
        documentoData: null,
        observacoes: null,
        anexos: [],
        vigente: true,
        dataInicioEstimada: true,
        justificativaEdicaoRetroativa: null,
        origem: null,
        sourceCode: null,
        sourceLabel: null,
        recordKind: null,
        lojaOrigemId: null,
        lojaDestinoId: null,
        importBatchId: null,
        createdAt: now,
        updatedAt: now,
        createdBy: ctx.uid,
        updatedBy: ctx.uid,
        deletedAt: null,
        status: 'active',
        ativo: true,
      };
      await this.deps.situationRecordRepository.create(record);
      criados.push(member.nomeCompleto);
    }
    return ok({ criados });
  }
}
