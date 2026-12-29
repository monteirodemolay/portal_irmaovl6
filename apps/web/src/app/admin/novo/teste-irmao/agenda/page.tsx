import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { findOwnMember } from '@/lib/membership/find-own-member';
import { AgendaDaLoja } from '@/modules/agenda/components/agenda-da-loja';
import {
  chaveDoDia,
  montarAgenda,
  type RespostaPresenca,
} from '@/modules/agenda/lib/agenda-da-loja';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Agenda · Portal do Irmão · Verdadeira Luz nº 06' };

// A Agenda da Loja, uma só (desenho aprovado por Luís em 29/12/2026): só
// sessões, reuniões e eventos. Aniversário fica no Início e nos Fatos da
// semana; compromisso particular do Irmão fica em /agenda.

const DIA = 86_400_000;
const aviso =
  'm-0 rounded-[18px] border border-[#e7dfca] bg-white p-[18px] text-[15px] text-[#43536b]';

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

export default async function AgendaIrmaoPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const container = createServerContainer();
  const podeLer = hasPermission(ctx, 'event:read');

  const agora = new Date();
  const de = new Date(agora.getTime() - 90 * DIA);
  const ate = new Date(agora.getTime() + 210 * DIA);

  const [eventos, member] = await Promise.all([
    podeLer
      ? safe(() => container.useCases.listEventsInRange.execute(ctx, { from: de, to: ate }))
      : Promise.resolve(null),
    findOwnMember(session),
  ]);

  const hoje = chaveDoDia(agora);
  const respostas = new Map<string, RespostaPresenca>();
  if (member) {
    await Promise.all(
      (eventos ?? [])
        .filter(
          (evento) => evento.exigeConfirmacaoPresenca && chaveDoDia(evento.dataInicio) >= hoje,
        )
        .slice(0, 40)
        .map(async (evento) => {
          const presenca = await safe(() =>
            container.repositories.eventAttendance.findByEventAndMember(evento.id, member.id),
          );
          respostas.set(evento.id, presenca?.statusPresenca ?? null);
        }),
    );
  }

  return (
    <div className="min-w-0">
      <h1 className="font-display m-0 text-[38px] font-bold leading-[1.05] text-[#0b1f3a]">
        Agenda da Loja
      </h1>
      <p className="m-0 mb-[18px] mt-1 text-[15px] text-[#43536b]">Sessões, reuniões e eventos.</p>

      {!podeLer ? (
        <p className={aviso}>A Agenda da Loja não está liberada para o seu acesso.</p>
      ) : eventos === null ? (
        <p className={aviso}>
          Não foi possível carregar a Agenda agora. Atualize a página em alguns instantes.
        </p>
      ) : (
        <AgendaDaLoja
          {...montarAgenda(eventos, agora, respostas)}
          hoje={hoje}
          primeiroMes={chaveDoDia(de).slice(0, 7)}
          ultimoMes={chaveDoDia(ate).slice(0, 7)}
        />
      )}

      <p className="m-0 mt-6">
        <Link
          href="/agenda"
          className="inline-flex min-h-11 items-center text-[15px] font-bold text-[#0b1f3a] underline underline-offset-4"
        >
          Meus compromissos particulares
        </Link>
      </p>
    </div>
  );
}
