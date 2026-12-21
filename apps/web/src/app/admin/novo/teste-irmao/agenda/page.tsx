import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { AttendanceButtons } from '@/modules/agenda/components/attendance-buttons';
import { findOwnMember } from '@/lib/membership/find-own-member';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Agenda · Portal do Irmão · Verdadeira Luz nº 06' };

// Etapa 1 do Portal do Irmão, Agenda opção 2 aprovada por Luís em
// 18/12/2026: lista compacta por mês, sem cartão de destaque. Sessões e
// eventos vêm do Banco de Dados atual, ligados ao Evento. Presença usa a
// ação existente e fotos entram pela tela existente do Evento, com
// curadoria da Administração. Nada é inventado: sem evento cadastrado, a
// tela diz isso com clareza.

const card =
  'rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.08)]';
const selo =
  'inline-flex items-center rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]';
const titulo = 'font-display text-2xl font-bold leading-tight text-[#0b1f3a]';
const texto = 'mt-2 text-[15px] leading-relaxed text-[#43536b]';
const vazio = 'mt-2 rounded-2xl bg-[#f7f1df] p-4 text-[15px] leading-relaxed text-[#43536b]';
const linkAcao =
  'inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]';

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

function partes(data: Date) {
  const d = data instanceof Date ? data : new Date(data);
  const fmt = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'America/Sao_Paulo' }).format(d);
  return {
    dia: fmt({ day: '2-digit' }),
    mesCurto: fmt({ month: 'short' }).replace('.', '').toUpperCase(),
    semana: fmt({ weekday: 'short' }).replace('.', '').toUpperCase(),
    mesAno: fmt({ month: 'long', year: 'numeric' }),
    completa: fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    hora: fmt({ hour: '2-digit', minute: '2-digit' }),
    chaveMes: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
  };
}

export default async function AgendaIrmaoPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const container = createServerContainer();
  const podeLer = hasPermission(ctx, 'event:read');

  const agora = new Date();
  const de = new Date(agora.getTime() - 90 * 86400000);
  const ate = new Date(agora.getTime() + 210 * 86400000);

  const [events, member] = await Promise.all([
    podeLer
      ? safe(() => container.useCases.listEventsInRange.execute(ctx, { from: de, to: ate }))
      : Promise.resolve(null),
    findOwnMember(session),
  ]);

  const lista = [...(events ?? [])].sort(
    (a, b) => +new Date(a.dataInicio) - +new Date(b.dataInicio),
  );
  const futuros = lista.filter((event) => +new Date(event.dataInicio) >= +agora);
  const realizados = lista.filter((event) => +new Date(event.dataInicio) < +agora).reverse();

  const presencas = new Map<string, 'confirmado' | 'recusado' | 'pendente' | null>();
  if (member) {
    await Promise.all(
      futuros
        .filter((event) => event.exigeConfirmacaoPresenca)
        .slice(0, 40)
        .map(async (event) => {
          const attendance = await safe(() =>
            container.repositories.eventAttendance.findByEventAndMember(event.id, member.id),
          );
          presencas.set(event.id, attendance?.statusPresenca ?? null);
        }),
    );
  }

  function agrupar<T extends { dataInicio: Date }>(itens: T[]) {
    const grupos: { chave: string; rotulo: string; itens: T[] }[] = [];
    for (const item of itens) {
      const p = partes(item.dataInicio);
      const grupo = grupos.find((g) => g.chave === p.chaveMes);
      if (grupo) grupo.itens.push(item);
      else grupos.push({ chave: p.chaveMes, rotulo: p.mesAno, itens: [item] });
    }
    return grupos;
  }

  const gruposFuturos = agrupar(futuros);
  const gruposRealizados = agrupar(realizados);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Agenda da Loja</span>
        <h1 className={`${titulo} mt-3`}>Sessões e eventos</h1>
        <p className={texto}>
          As sessões ordinárias da Verdadeira Luz nº 06 acontecem às segundas-feiras. A Agenda
          mostra somente sessões e eventos confirmados e cadastrados pela Loja.
        </p>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          <Link href="/admin/novo/teste-irmao" className={linkAcao}>
            Voltar às boas-vindas
          </Link>
          <Link href="/admin/novo/teste-irmao/avisos" className={linkAcao}>
            Avisos
          </Link>
          <Link href="/admin/novo/teste-irmao/palavra-e-noticias" className={linkAcao}>
            Palavra e Notícias
          </Link>
        </p>
      </section>

      {!podeLer ? (
        <section className={card}>
          <p className={vazio}>A Agenda institucional não está liberada para o seu acesso.</p>
        </section>
      ) : futuros.length === 0 && realizados.length === 0 ? (
        <section className={card}>
          <p className={vazio}>
            Nenhuma sessão ou evento cadastrado neste período. Assim que a Loja confirmar a Agenda,
            as sessões aparecem aqui, mês a mês.
          </p>
        </section>
      ) : null}

      {gruposFuturos.map((grupo) => (
        <section key={grupo.chave} className={card}>
          <h2 className={`${titulo} capitalize`}>{grupo.rotulo}</h2>
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
            {grupo.itens.map((event) => {
              const p = partes(event.dataInicio);
              const status = presencas.get(event.id) ?? null;
              return (
                <article
                  key={event.id}
                  className="grid min-w-0 grid-cols-[64px_minmax(0,1fr)] gap-3 rounded-2xl bg-[#f7f1df] p-4 sm:grid-cols-[76px_minmax(0,1fr)]"
                >
                  <div className="min-w-0 text-center">
                    <strong className="font-display block text-3xl leading-none text-[#0b1f3a]">
                      {p.dia}
                    </strong>
                    <span className="mt-1 block text-xs font-extrabold uppercase tracking-wide text-[#8a6d12]">
                      {p.semana}
                    </span>
                    <span className="block text-xs font-bold uppercase text-[#687386]">
                      {p.mesCurto}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <strong className="block text-[17px] leading-snug text-[#0b1f3a]">
                      {event.titulo}
                    </strong>
                    <p className={texto}>
                      <span className="capitalize">{p.completa}</span>, às {p.hora}
                      {event.local ? ` · ${event.local}` : ''}
                    </p>
                    {event.descricao ? <p className={texto}>{event.descricao}</p> : null}
                    {status ? (
                      <p className="m-0 mt-2 text-sm font-extrabold text-[#8a6d12]">
                        Sua resposta: {status}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {event.exigeConfirmacaoPresenca ? (
                        <AttendanceButtons eventId={event.id} currentStatus={status} />
                      ) : null}
                      <Link href={`/eventos/${event.id}/enviar-fotos`} className={linkAcao}>
                        Enviar fotos
                      </Link>
                      <Link href={`/eventos/${event.id}`} className={linkAcao}>
                        Ver o Evento
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}

      {gruposRealizados.map((grupo) => (
        <section key={grupo.chave} className={card}>
          <span className={selo}>Já realizada</span>
          <h2 className={`${titulo} mt-3 capitalize`}>{grupo.rotulo}</h2>
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
            {grupo.itens.map((event) => {
              const p = partes(event.dataInicio);
              return (
                <article
                  key={event.id}
                  className="grid min-w-0 grid-cols-[64px_minmax(0,1fr)] gap-3 rounded-2xl border border-[#e7dfca] p-4 sm:grid-cols-[76px_minmax(0,1fr)]"
                >
                  <div className="min-w-0 text-center">
                    <strong className="font-display block text-3xl leading-none text-[#0b1f3a]">
                      {p.dia}
                    </strong>
                    <span className="mt-1 block text-xs font-extrabold uppercase tracking-wide text-[#8a6d12]">
                      {p.semana}
                    </span>
                    <span className="block text-xs font-bold uppercase text-[#687386]">
                      {p.mesCurto}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <strong className="block text-[17px] leading-snug text-[#0b1f3a]">
                      {event.titulo}
                    </strong>
                    <p className={texto}>
                      <span className="capitalize">{p.completa}</span>
                      {event.local ? ` · ${event.local}` : ''}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Link href={`/eventos/${event.id}/enviar-fotos`} className={linkAcao}>
                        Enviar fotos do evento
                      </Link>
                      <Link href={`/eventos/${event.id}`} className={linkAcao}>
                        Ver registro da sessão
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
