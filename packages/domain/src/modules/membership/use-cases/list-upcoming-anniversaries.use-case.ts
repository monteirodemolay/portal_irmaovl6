import { type MemberDegree } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { computeNextOccurrence } from './anniversary-date';
import type { Member } from '../entities/member.entity';
import type { IMemberRepository } from '../repositories/member.repository';

export type AnniversaryKind =
  'iniciacao' | 'elevacao' | 'exaltacao' | 'nascimento' | 'conjuge' | 'filho';

export interface UpcomingAnniversaryEntry {
  memberId: string;
  nomeCompleto: string;
  fotoUrl: string | null;
  grau: MemberDegree;
  kind: AnniversaryKind;
  data: Date;
  /**
   * Dia/mês da ocorrência como números — usados pela UI pra exibir a data
   * (`anniversaryHeadline`), nunca `data` diretamente. Ver o comentário de
   * `NextOccurrence.dia`/`mes` em `anniversary-date.ts`: um `Date` que
   * atravessa a fronteira servidor/cliente do React (este painel é um
   * Client Component) é reconstruído no fuso do navegador do Irmão, o que
   * pode deslocar o dia exibido (bug relatado pelo Administrador).
   */
  dia: number;
  mes: number;
  /**
   * Nunca exibido pra `nascimento`/`conjuge`/`filho` (convenção da UI, ver
   * `anniversaryHeadline`) — pra `conjuge`/`filho` sem ano conhecido
   * (`conjugeAniversarioDia/Mes`, `MemberChild`), este número não representa
   * uma idade real, só sobra do cálculo de `computeNextOccurrence` sobre um
   * ano fictício.
   */
  anosCompletos: number;
  diasAte: number;
  /**
   * Ano da ocorrência dentro da janela pedida (o dia/mês acima cai neste
   * ano). Com `desde` no passado (semana fechada), permite à tela saber se
   * a data já passou sem depender do fuso do navegador.
   */
  anoOcorrencia: number;
  /**
   * `true` quando a data cadastrada tem o ano real: só então
   * `anosCompletos` é uma idade (ou tempo de Iniciação) verdadeira.
   * Fallbacks de dia/mês (nascimento sem ano, cônjuge sem ano, filhos)
   * vêm com `false` e a tela não mostra número de anos.
   */
  anoConhecido: boolean;
  /** WhatsApp do Irmão do cadastro, para o botão de parabéns no privado. */
  whatsapp: string | null;
  /** Só preenchido para `kind === 'conjuge'` — nome de quem faz aniversário. */
  conjugeNome: string | null;
  /** Só preenchido para `kind === 'filho'` — nome de quem faz aniversário. */
  filhoNome: string | null;
  /**
   * WhatsApp do familiar (cônjuge ou filho), opcional, preenchido pelo
   * Irmão ou pelo Chanceler ao enviar os parabéns. `null` para o Irmão.
   */
  familiarWhatsapp: string | null;
  /** Id do filho em `Member.filhos`, para salvar o WhatsApp dele. */
  filhoId: string | null;
  /** Sexo do filho (`M`/`F`), para escrever filho ou filha; `null` fora de filho ou sem informação. */
  filhoSexo: 'M' | 'F' | null;
}

/**
 * Ano fictício usado só pra montar um `Date` de dia/mês sem ano conhecido
 * (cônjuge sem `conjugeDataNascimento`, filhos) — precisa ser bissexto pra
 * 29/fev não estourar pra 1º/março (`safeDateForYear` corrige contra o ano
 * REAL de destino, não este). Nunca aparece pro usuário: `anosCompletos`
 * derivado dele nunca é exibido pra esses dois `kind`s.
 */
const UNKNOWN_YEAR_PLACEHOLDER = 2000;

export interface ListUpcomingAnniversariesDeps {
  memberRepository: IMemberRepository;
  clock: IClock;
}

export interface ListUpcomingAnniversariesInput {
  /** Janela de dias à frente considerada (padrão 7 — "esta semana"). */
  withinDays?: number;
  /**
   * Início da janela (padrão: agora). A semana fechada da tela Fatos da
   * semana passa a segunda-feira às 12h UTC (manhã em São Paulo), para
   * que dias já passados da semana continuem na lista.
   */
  desde?: Date;
}

/**
 * Elevação e Exaltação saíram das comemorações por decisão de Luís
 * (19/12/2026): ficam só no cadastro e no perfil. O tipo continua aceitando
 * esses valores para não quebrar telas antigas que ainda os rotulam.
 */
const KIND_FIELDS: Array<[AnniversaryKind, keyof Member]> = [
  ['iniciacao', 'dataIniciacao'],
  ['nascimento', 'dataNascimento'],
  ['conjuge', 'conjugeDataNascimento'],
];

/**
 * Painel "Hoje/Esta semana na Loja" da Tela Principal — computa em tempo de
 * request a partir das datas já cadastradas no Member (iniciação, elevação,
 * exaltação, nascimento), sem gravar `Event`/depender do cron
 * `birthday-reminder`. É dado cadastral administrativo, não dado voluntário
 * da Central VL6 — por isso exige só `member:read` (que todo Irmão já tem),
 * aparecendo mesmo para quem nunca publicou nada na Central.
 */
export class ListUpcomingAnniversariesUseCase {
  constructor(private readonly deps: ListUpcomingAnniversariesDeps) {}

  async execute(
    ctx: AuthContext,
    input: ListUpcomingAnniversariesInput = {},
  ): Promise<UpcomingAnniversaryEntry[]> {
    requirePermission(ctx, 'member:read');

    const withinDays = input.withinDays ?? 7;
    const hoje = input.desde ?? this.deps.clock.now();

    const { items } = await this.deps.memberRepository.search(
      { tenantId: ctx.tenantId },
      { limit: 1000 },
    );

    const entries: UpcomingAnniversaryEntry[] = [];
    for (const member of items) {
      // Só Irmãos regulares (situação Ativo) e seus familiares entram nas
      // comemorações (decisão de Luís, 19/12/2026). Licenciado, suspenso,
      // desligado e In Memoriam ficam fora, com os respectivos familiares.
      if (member.situacao !== 'ativo') continue;

      // O viúvo conserva os dados da cunhada no cadastro, em respeito à
      // memória dela, mas ela não entra nos parabéns (30/12/2026).
      const viuvo = member.estadoCivil === 'viuvo';

      for (const [kind, field] of KIND_FIELDS) {
        if (viuvo && kind === 'conjuge') continue;
        const data = member[field];
        if (!(data instanceof Date)) continue;

        const { diasAte, anosCompletos, dia, mes } = computeNextOccurrence(hoje, data);
        if (diasAte > withinDays) continue;

        entries.push({
          memberId: member.id,
          nomeCompleto: member.nomeCompleto,
          fotoUrl: member.fotoUrl,
          grau: member.grau,
          kind,
          data,
          dia,
          mes,
          anosCompletos,
          diasAte,
          anoOcorrencia: anoDaOcorrencia(hoje, diasAte),
          anoConhecido: true,
          whatsapp: member.whatsapp,
          conjugeNome: kind === 'conjuge' ? member.conjugeNome : null,
          filhoNome: null,
          familiarWhatsapp: kind === 'conjuge' ? (member.conjugeWhatsapp ?? null) : null,
          filhoId: null,
          filhoSexo: null,
        });
      }

      // Fallback do próprio aniversário do Irmão sem ano conhecido — só
      // quando `dataNascimento` não existe; nunca sobrescreve a data
      // completa quando ela já foi informada. Mesmo padrão do fallback da
      // cônjuge logo abaixo.
      if (!member.dataNascimento && member.aniversarioDia && member.aniversarioMes) {
        const data = new Date(
          UNKNOWN_YEAR_PLACEHOLDER,
          member.aniversarioMes - 1,
          member.aniversarioDia,
        );
        const {
          diasAte,
          anosCompletos,
          dia: diaOcorrencia,
          mes: mesOcorrencia,
        } = computeNextOccurrence(hoje, data);
        if (diasAte <= withinDays) {
          entries.push({
            memberId: member.id,
            nomeCompleto: member.nomeCompleto,
            fotoUrl: member.fotoUrl,
            grau: member.grau,
            kind: 'nascimento',
            data,
            dia: diaOcorrencia,
            mes: mesOcorrencia,
            anosCompletos,
            diasAte,
            anoOcorrencia: anoDaOcorrencia(hoje, diasAte),
            anoConhecido: false,
            whatsapp: member.whatsapp,
            conjugeNome: null,
            filhoNome: null,
            familiarWhatsapp: null,
            filhoId: null,
            filhoSexo: null,
          });
        }
      }

      // Fallback do aniversário da cônjuge sem ano conhecido — só quando
      // `conjugeDataNascimento` (data completa, preenchida pelo próprio
      // Irmão) não existe; nunca sobrescreve a data completa quando ela já
      // foi informada.
      if (
        !viuvo &&
        !member.conjugeDataNascimento &&
        member.conjugeAniversarioDia &&
        member.conjugeAniversarioMes
      ) {
        const data = new Date(
          UNKNOWN_YEAR_PLACEHOLDER,
          member.conjugeAniversarioMes - 1,
          member.conjugeAniversarioDia,
        );
        const {
          diasAte,
          anosCompletos,
          dia: diaOcorrencia,
          mes: mesOcorrencia,
        } = computeNextOccurrence(hoje, data);
        if (diasAte <= withinDays) {
          entries.push({
            memberId: member.id,
            nomeCompleto: member.nomeCompleto,
            fotoUrl: member.fotoUrl,
            grau: member.grau,
            kind: 'conjuge',
            data,
            dia: diaOcorrencia,
            mes: mesOcorrencia,
            anosCompletos,
            diasAte,
            anoOcorrencia: anoDaOcorrencia(hoje, diasAte),
            anoConhecido: false,
            whatsapp: member.whatsapp,
            conjugeNome: member.conjugeNome,
            filhoNome: null,
            familiarWhatsapp: member.conjugeWhatsapp ?? null,
            filhoId: null,
            filhoSexo: null,
          });
        }
      }

      for (const filho of member.filhos ?? []) {
        const data = new Date(
          UNKNOWN_YEAR_PLACEHOLDER,
          filho.aniversarioMes - 1,
          filho.aniversarioDia,
        );
        const { diasAte, anosCompletos, dia, mes } = computeNextOccurrence(hoje, data);
        if (diasAte > withinDays) continue;

        entries.push({
          memberId: member.id,
          nomeCompleto: member.nomeCompleto,
          fotoUrl: member.fotoUrl,
          grau: member.grau,
          kind: 'filho',
          data,
          dia,
          mes,
          anosCompletos,
          diasAte,
          anoOcorrencia: anoDaOcorrencia(hoje, diasAte),
          anoConhecido: false,
          whatsapp: member.whatsapp,
          conjugeNome: null,
          filhoNome: filho.nome,
          familiarWhatsapp: filho.whatsapp ?? null,
          filhoId: filho.id ?? null,
          filhoSexo: filho.sexo ?? null,
        });
      }
    }

    // Aceite tácito (decisão de Luís, 19/12/2026, registrada nos Termos de
    // Uso e na Política de Privacidade): dentro do Portal, com login, todo
    // Irmão vê aniversários (com idade quando há ano), Iniciações e
    // aniversários dos familiares dos outros Irmãos. Só situação Ativo
    // entra (filtro acima).
    const visiveis = entries;

    const LOW_PRIORITY_KINDS: AnniversaryKind[] = ['nascimento', 'conjuge', 'filho'];
    return visiveis.sort((a, b) => {
      if (a.diasAte !== b.diasAte) return a.diasAte - b.diasAte;
      const aLow = LOW_PRIORITY_KINDS.includes(a.kind);
      const bLow = LOW_PRIORITY_KINDS.includes(b.kind);
      if (aLow !== bLow) return aLow ? 1 : -1;
      return a.nomeCompleto.localeCompare(b.nomeCompleto);
    });
  }
}

/** Ano civil (São Paulo) do dia que fica `diasAte` dias depois de `desde`. */
function anoDaOcorrencia(desde: Date, diasAte: number): number {
  const alvo = new Date(desde.getTime() + diasAte * 86_400_000);
  return Number(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(
      alvo,
    ),
  );
}
