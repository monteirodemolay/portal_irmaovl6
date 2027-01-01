import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import { err, NotFoundError, ok, type Result } from '../../../shared/result';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { Member } from '../../membership/entities/member.entity';
import type { MemberCentralProfile } from '../entities/member-central-profile.entity';
import {
  contatoParaGravar,
  DADOS_DE_CONTATO,
  ladosDoContato,
  mesmoContato,
  type DadoDeContato,
} from '../lib/contatos-do-irmao';
import type { IMemberCentralProfileRepository } from '../repositories/member-central-profile.repository';

export interface UnificarContatosDoIrmaoDeps {
  memberRepository: IMemberRepository;
  memberCentralProfileRepository: IMemberCentralProfileRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

export interface UnificarContatosDoIrmaoInput {
  memberId: string;
  /** Une só este dado. Sem ele, une tudo o que é igual ou só existe no registro antigo. */
  dado?: DadoDeContato;
  /** Decisão da Administração sobre `dado`, quando os dois registros discordam. */
  escolha?: 'atual' | 'antigo';
}

export interface UnificarContatosDoIrmaoResult {
  unidos: DadoDeContato[];
  /** Discordam e ninguém escolheu. */
  paraDecidir: DadoDeContato[];
  /** O valor antigo não serve como endereço da rede; precisa de correção à mão. */
  invalidos: DadoDeContato[];
}

/**
 * Passa os contatos antigos do Irmão para o registro único (documento 41).
 * O registro antigo não é apagado: o dado entra em `dadosUnificados` e as
 * telas deixam de ler o antigo. O que discorda só muda com escolha.
 */
export class UnificarContatosDoIrmaoUseCase {
  constructor(private readonly deps: UnificarContatosDoIrmaoDeps) {}

  async execute(
    ctx: AuthContext,
    input: UnificarContatosDoIrmaoInput,
  ): Promise<Result<UnificarContatosDoIrmaoResult>> {
    requirePermission(ctx, 'member:update');
    requirePermission(ctx, 'memberCentral:manage');

    const member = await this.deps.memberRepository.findById(input.memberId);
    if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
      return err(new NotFoundError('Member', input.memberId));
    }
    const profile = await this.deps.memberCentralProfileRepository.findByMemberId(
      ctx.tenantId,
      member.id,
    );

    const resultado: UnificarContatosDoIrmaoResult = { unidos: [], paraDecidir: [], invalidos: [] };
    const gravar: Partial<Record<DadoDeContato, string>> = {};
    for (const dado of input.dado ? [input.dado] : DADOS_DE_CONTATO) {
      if (member.dadosUnificados?.includes(dado)) continue;
      const { atual, antigo } = ladosDoContato(dado, member, profile);
      if (!antigo) continue;
      const igual = atual !== null && mesmoContato(dado, atual, antigo);
      const escolha = input.dado ? input.escolha : undefined;
      if (atual && !igual && !escolha) {
        resultado.paraDecidir.push(dado);
        continue;
      }
      if (!atual || (!igual && escolha === 'antigo')) {
        const valor = contatoParaGravar(dado, antigo);
        if (!valor) {
          resultado.invalidos.push(dado);
          continue;
        }
        gravar[dado] = valor;
      }
      resultado.unidos.push(dado);
    }
    if (resultado.unidos.length === 0) return ok(resultado);

    const carimbo = { updatedAt: this.deps.clock.now(), updatedBy: ctx.uid };
    const { whatsapp, apresentacao, ...redes } = gravar;
    // Primeiro o perfil, depois o cadastro com a marca: se a primeira gravação
    // falhar, nada fica marcado como unido e o registro antigo segue valendo.
    if (apresentacao || Object.keys(redes).length > 0) {
      const base = profile ?? this.perfilVazio(ctx, member);
      const novo: MemberCentralProfile = {
        ...base,
        apresentacao: apresentacao ?? base.apresentacao ?? null,
        externalLinks: { ...base.externalLinks, ...redes },
        ...carimbo,
      };
      if (profile) await this.deps.memberCentralProfileRepository.update(novo);
      else await this.deps.memberCentralProfileRepository.create(novo);
    }
    await this.deps.memberRepository.update({
      ...member,
      whatsapp: whatsapp ?? member.whatsapp ?? null,
      dadosUnificados: [...(member.dadosUnificados ?? []), ...resultado.unidos],
      ...carimbo,
    });
    return ok(resultado);
  }

  private perfilVazio(ctx: AuthContext, member: Member): MemberCentralProfile {
    const now = this.deps.clock.now();
    return {
      id: this.deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      memberId: member.id,
      apresentacao: null,
      interesses: null,
      cidadeExibicao: null,
      areaAtuacao: null,
      areaAtuacaoOutra: null,
      especializacao: null,
      especializacaoOutra: null,
      formacao: null,
      resumoProfissional: null,
      negocios: [],
      historicoProfissional: [],
      formacaoAcademica: [],
      competencias: [],
      servicos: [],
      afiliacoes: [],
      lojasVisitadas: null,
      interessesMaconicos: null,
      externalLinks: {
        whatsapp: null,
        instagram: null,
        facebook: null,
        linkedin: null,
        lattes: null,
        site: null,
      },
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };
  }
}
