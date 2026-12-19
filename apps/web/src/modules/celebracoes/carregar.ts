import 'server-only';
import { hasPermission, resolveEffectivePublication, type AuthContext } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { montarFatos, type Fato } from './fatos';
import { escolherMensagemAniversario } from './mensagens-aniversario';
import { lerMensagensDoAno, type MensagemChanceler } from './mensagens-do-chanceler';
import { desdeDaSemana, hojeCivil } from './semana';

/** Cargos que, além do Administrador, veem o Roteiro e enviam os parabéns. */
const CARGOS_GESTORES = ['chanceler', 'veneravel_mestre', 'secretario'];

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

/** Administrador, Chanceler, Venerável Mestre ou Secretário da Gestão vigente. */
export async function podeGerirComemoracoes(ctx: AuthContext, userId: string): Promise<boolean> {
  if (hasPermission(ctx, 'member:manage')) return true;
  if (!hasPermission(ctx, 'boardTerm:read')) return false;
  const container = createServerContainer();
  const [meu, board] = await Promise.all([
    safe(() => container.repositories.member.findByUserId(ctx.tenantId, userId)),
    safe(() => container.useCases.getActiveBoard.execute(ctx)),
  ]);
  if (!meu || !board) return false;
  return board.seats.some(
    (seat) => seat.member.id === meu.id && CARGOS_GESTORES.includes(seat.assignment.cargo),
  );
}

export interface FatoComMensagem extends Fato {
  /** Mensagem do dia: a do Chanceler, se houver, ou a do banco de textos. */
  mensagem: string | null;
  assinatura: string | null;
  mensagemExclusiva: boolean;
  /** WhatsApp liberado para o Irmão logado tocar em "Parabenizar". */
  whatsappVisivel: boolean;
}

export interface Comemoracoes {
  hoje: string;
  meuMemberId: string | null;
  podeGerir: boolean;
  fatos: FatoComMensagem[];
}

/**
 * Carrega os fatos de uma janela de dias a partir de uma segunda-feira, com
 * uma única leitura do cadastro (cota do Firestore). Usado pela tela
 * inicial (7 dias) e pela tela Fatos da semana (semana anterior + 3).
 */
export async function carregarComemoracoes(
  ctx: AuthContext,
  userId: string,
  segunda: string,
  dias: number,
): Promise<Comemoracoes> {
  const container = createServerContainer();
  const tenantId = ctx.tenantId;
  const hoje = hojeCivil();

  const [meu, entradas, board, settings] = await Promise.all([
    safe(() => container.repositories.member.findByUserId(tenantId, userId)).then(
      async (m) =>
        m ?? (await safe(() => container.repositories.member.findByUserId(tenantId, ctx.uid))),
    ),
    hasPermission(ctx, 'member:read')
      ? safe(() =>
          container.useCases.listUpcomingAnniversaries.execute(ctx, {
            desde: desdeDaSemana(segunda),
            withinDays: dias - 1,
          }),
        )
      : null,
    hasPermission(ctx, 'boardTerm:read')
      ? safe(() => container.useCases.getActiveBoard.execute(ctx))
      : null,
    safe(() => container.repositories.publicationSettings.listByTenant(tenantId)),
  ]);

  const meuMemberId = meu?.id ?? null;
  const cargoGestor = Boolean(
    meuMemberId &&
    board?.seats.some(
      (seat) => seat.member.id === meuMemberId && CARGOS_GESTORES.includes(seat.assignment.cargo),
    ),
  );
  const podeGerir = hasPermission(ctx, 'member:manage') || cargoGestor;

  const fatos = montarFatos(entradas ?? [], { meuMemberId, hoje });
  const porMembro = new Map((settings ?? []).map((s) => [s.memberId, s]));

  // Mensagens exclusivas: o Irmão lê a própria; quem gere lê todas.
  const comMensagem = fatos.filter((f) => f.kind !== 'iniciacao' && (podeGerir || f.proprio));
  const exclusivas: Map<string, MensagemChanceler> =
    (await safe(() =>
      lerMensagensDoAno(
        tenantId,
        fatos.filter((f) => podeGerir || f.proprio).map((f) => ({ chave: f.chave, ano: f.ano })),
      ),
    )) ?? new Map();

  return {
    hoje,
    meuMemberId,
    podeGerir,
    fatos: fatos.map((f) => {
      const exclusiva = exclusivas.get(`${f.chave}__${f.ano}`) ?? null;
      const usaBanco = comMensagem.includes(f);
      const mensagem =
        exclusiva?.texto ??
        (usaBanco
          ? escolherMensagemAniversario({
              chave: f.chave,
              ano: f.ano,
              nome: f.nome,
              tipo: f.kind === 'nascimento' ? 'irmao' : f.kind === 'conjuge' ? 'conjuge' : 'filho',
              irmaoNome: f.irmaoNome,
            })
          : null);
      const contatos = resolveEffectivePublication(porMembro.get(f.memberId) ?? null).contacts;
      return {
        ...f,
        mensagem,
        assinatura: exclusiva?.assinatura ?? null,
        mensagemExclusiva: Boolean(exclusiva),
        whatsappVisivel: Boolean(f.whatsappIrmao) && (podeGerir || contatos.whatsapp),
      };
    }),
  };
}
