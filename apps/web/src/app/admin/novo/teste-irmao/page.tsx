import Link from 'next/link';
import type { UpcomingAnniversaryEntry } from '@vl6/domain';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getBoardPositionLabel } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { getUpcomingEventsForPortal } from '@/lib/agenda/get-upcoming-events';
import { AttendanceButtons } from '@/modules/agenda/components/attendance-buttons';
import { editorialHref, splitPalavraENoticias } from '@/modules/content/lib/palavra-do-veneravel';
import { FotoIrmao } from './foto-irmao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Portal do Irmão · Verdadeira Luz nº 06' };

// Primeira tela leve do Irmão (mock-up aprovado por Luís em 18/12/2026):
// identificação curta, Venerável, próxima sessão com presença, Palavra,
// datas da semana, aviso somente quando existir e acesso rápido. O perfil
// completo mora em Meu perfil; Notícias seguem no Site e na Palavra e
// Notícias; In Memoriam segue na Memória da Loja. Esta página só lê.

const card = 'min-w-0 rounded-2xl border border-[#e7dfca] bg-white/90 p-4 sm:p-5';
const tag = 'm-0 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8a6d12]';
const linkTexto = 'text-sm font-extrabold text-[#8a6d12]';

const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

function dataHoraBr(data: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(data);
}

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

function quando(dias: number): string {
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  return `em ${dias} dias`;
}

function descreverData(
  entry: UpcomingAnniversaryEntry,
  meuMemberId: string | null,
): { titulo: string; detalhe: string } {
  const proprio = entry.memberId === meuMemberId;
  const marco =
    entry.kind === 'iniciacao'
      ? 'Aniversário de Iniciação'
      : entry.kind === 'elevacao'
        ? 'Aniversário de Elevação'
        : entry.kind === 'exaltacao'
          ? 'Aniversário de Exaltação'
          : 'Aniversário';
  if (proprio) {
    if (entry.kind === 'conjuge') {
      return {
        titulo: 'Sua família',
        detalhe: `Aniversário de ${entry.conjugeNome ?? 'sua cunhada'}`,
      };
    }
    if (entry.kind === 'filho') {
      return { titulo: 'Sua família', detalhe: `Aniversário de ${entry.filhoNome ?? 'seu filho'}` };
    }
    return { titulo: 'Sua data', detalhe: entry.kind === 'nascimento' ? 'Seu aniversário' : marco };
  }
  return { titulo: `Ir. ${entry.nomeCompleto}`, detalhe: marco };
}

const ATALHOS = [
  { href: '/admin/novo/teste-irmao/comunidade', rotulo: 'Comunidade', icone: '⚭' },
  { href: '/admin/novo/teste-irmao/biblioteca', rotulo: 'Biblioteca', icone: '❧' },
  { href: '/admin/novo/teste-irmao/conhecimento', rotulo: 'Conhecimento', icone: '✦' },
  { href: '/admin/novo/teste-irmao/memoria', rotulo: 'Memória da Loja', icone: '⌂' },
  { href: '/admin/novo/teste-irmao/cartas', rotulo: 'Minhas cartas', icone: '✉' },
  { href: '/business', rotulo: 'VL6 Business', icone: '◇' },
];

export default async function PortalIrmaoInicioPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const tenantId = ctx.tenantId;
  const container = createServerContainer();
  const pode = (permissao: Parameters<typeof hasPermission>[1]) => hasPermission(ctx, permissao);

  const member =
    (await safe(() => container.repositories.member.findByUserId(tenantId, session.user.id))) ??
    (await safe(() => container.repositories.member.findByUserId(tenantId, ctx.uid)));

  const [board, events, announcements, newsPage, datas] = await Promise.all([
    pode('boardTerm:read') ? safe(() => container.useCases.getActiveBoard.execute(ctx)) : null,
    safe(() => getUpcomingEventsForPortal()),
    pode('announcement:read')
      ? safe(() => container.useCases.listActiveAnnouncements.execute(tenantId))
      : null,
    safe(() => container.useCases.listPublishedNews.execute(tenantId, { limit: 12 })),
    pode('member:read')
      ? safe(() => container.useCases.listUpcomingAnniversaries.execute(ctx, { withinDays: 7 }))
      : null,
  ]);

  const nome = member?.nomeCompleto ?? 'Irmão';
  const grau = member ? MEMBER_DEGREE_LABELS[member.grau] : null;
  const iniciacaoMesAno = member?.dataIniciacao
    ? new Intl.DateTimeFormat('pt-BR', {
        month: 'long',
        year: 'numeric',
        timeZone: 'America/Sao_Paulo',
      }).format(member.dataIniciacao)
    : null;
  const cargoAtual = member ? board?.seats.find((seat) => seat.member.id === member.id) : null;
  const veneravel = board?.seats.find((seat) => seat.assignment.cargo === 'veneravel_mestre');
  const proxima = (events ?? [])[0] ?? null;
  const presenca =
    proxima && member
      ? await safe(() =>
          container.repositories.eventAttendance.findByEventAndMember(proxima.id, member.id),
        )
      : null;
  const palavraAtual = splitPalavraENoticias(newsPage?.items ?? []).palavra[0] ?? null;
  const aviso = (announcements ?? [])[0] ?? null;
  const datasSemana = (datas ?? []).slice(0, 4);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5 sm:gap-4">
      <section className={`${card} flex items-center gap-4`}>
        <div className="relative shrink-0">
          <FotoIrmao
            fotoUrl={member?.fotoUrl ?? null}
            nome={nome}
            tamanho="quadrada"
            ajuste={member?.fotoAjuste ?? null}
          />
          {member ? (
            <Link
              href="/admin/novo/teste-irmao/editar-perfil#foto"
              aria-label="Trocar foto de perfil"
              className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#0b1f3a] text-xs text-[#c9a227]"
            >
              ✎
            </Link>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-xs text-[#687386]">Bem-vindo,</p>
          <h1 className="font-display m-0 text-[24px] font-bold leading-tight text-[#0b1f3a] sm:text-[30px]">
            Ir. {nome}
          </h1>
          {member ? (
            <p className="m-0 mt-1 text-[13px] text-[#43536b]">
              {grau}
              {iniciacaoMesAno ? ` · Iniciado em ${iniciacaoMesAno}` : ''}
            </p>
          ) : (
            <p className="m-0 mt-1 text-[13px] text-[#43536b]">
              Acesso ainda não vinculado ao cadastro. Procure a Secretaria da Loja.
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            {cargoAtual ? (
              <span className="rounded-full bg-[#f3ead0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#8a6d12]">
                {getBoardPositionLabel(cargoAtual.assignment.cargo)}
              </span>
            ) : null}
            {member ? (
              <Link href="/admin/novo/teste-irmao/meu-perfil" className={linkTexto}>
                Meu perfil ›
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {member && !member.dataNascimento ? (
        <Link
          href="/admin/novo/teste-irmao/editar-perfil#dados-pessoais"
          className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#e7dfca] bg-[#fbf6e6] px-4 py-3 text-sm text-[#0b1f3a]"
        >
          <span className="min-w-0 flex-1">
            <strong className="block">Complete seu cadastro</strong>
            Informe sua data de nascimento com o ano.
          </span>
          <span aria-hidden="true" className="text-[#8a6d12]">
            ›
          </span>
        </Link>
      ) : null}

      <div aria-hidden="true" className="flex items-center gap-2.5 text-[11px] text-[#c9a227]">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#c9a227]" />✦
        <span className="h-px flex-1 bg-gradient-to-r from-[#c9a227] to-transparent" />
      </div>

      <Link
        href="/inicio/gestao"
        aria-label="Abrir a Gestão vigente"
        className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#0b1f3a] px-4 py-3.5 text-white"
      >
        <FotoIrmao
          fotoUrl={veneravel?.member.fotoUrl ?? null}
          nome={veneravel?.member.nomeCompleto ?? 'Venerável Mestre'}
          tamanho="pequena"
        />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#c9a227]">
            Venerável Mestre{board ? ` · Gestão ${board.term.nome}` : ''}
          </span>
          <strong className="font-display block truncate text-lg font-semibold">
            {veneravel ? `Ir. ${veneravel.member.nomeCompleto}` : 'Gestão vigente'}
          </strong>
        </span>
        <span aria-hidden="true" className="text-[#c9a227]">
          ›
        </span>
      </Link>

      <section className={card}>
        <p className={tag}>Próxima sessão</p>
        {proxima ? (
          <>
            <h2 className="font-display m-0 mt-1 text-[22px] font-bold leading-tight text-[#0b1f3a]">
              {proxima.titulo}
            </h2>
            <p className="m-0 mt-1 text-[14px] text-[#43536b]">
              {dataHoraBr(proxima.dataInicio)}
              {proxima.local ? ` · ${proxima.local}` : ''}
            </p>
            {member ? (
              <div className="mt-3">
                <AttendanceButtons
                  eventId={proxima.id}
                  currentStatus={presenca?.statusPresenca ?? null}
                />
              </div>
            ) : null}
          </>
        ) : (
          <p className="m-0 mt-1 text-[14px] text-[#43536b]">
            A próxima sessão será divulgada em breve.
          </p>
        )}
        <Link href="/admin/novo/teste-irmao/agenda" className={`${linkTexto} mt-3 inline-block`}>
          Agenda completa ›
        </Link>
      </section>

      <section className={card}>
        <p className={tag}>Palavra do Venerável</p>
        {palavraAtual ? (
          <h2 className="font-display m-0 mt-1 text-[19px] font-semibold leading-snug text-[#0b1f3a]">
            {palavraAtual.titulo}
          </h2>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {palavraAtual ? (
            <Link
              href={editorialHref(palavraAtual)}
              className="inline-flex min-h-10 items-center rounded-xl bg-[#0b1f3a] px-4 text-sm font-extrabold text-white"
            >
              Abrir a Palavra
            </Link>
          ) : null}
          <Link href="/inicio/palavra-do-veneravel" className={linkTexto}>
            Consultar o arquivo ›
          </Link>
        </div>
      </section>

      {datasSemana.length > 0 ? (
        <section className={card}>
          <div className="flex items-baseline gap-2">
            <p className={`${tag} flex-1`}>Datas da semana</p>
            <Link
              href="/admin/novo/teste-irmao/agenda"
              className="text-[12.5px] font-extrabold text-[#8a6d12]"
            >
              Ver na Agenda ›
            </Link>
          </div>
          <ul className="m-0 mt-2 list-none p-0">
            {datasSemana.map((entry, indice) => {
              const { titulo, detalhe } = descreverData(entry, member?.id ?? null);
              return (
                <li
                  key={`${entry.memberId}-${entry.kind}-${indice}`}
                  className="flex min-w-0 items-center gap-3 border-b border-[#f0ead9] py-2 last:border-b-0"
                >
                  <span className="w-11 shrink-0 text-center leading-none">
                    <strong className="font-display block text-[22px] text-[#0b1f3a]">
                      {entry.dia}
                    </strong>
                    <span className="text-[10px] font-extrabold text-[#8a6d12]">
                      {MESES[entry.mes - 1]}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1 text-[14px]">
                    <strong className="block truncate text-[#0b1f3a]">{titulo}</strong>
                    <span className="block text-[12px] text-[#687386]">
                      {detalhe} · {quando(entry.diasAte)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {aviso ? (
        <section className="min-w-0 rounded-xl border-l-4 border-[#c9a227] bg-[#fbf4df] px-4 py-3">
          <p className={tag}>Aviso importante</p>
          <strong className="mt-0.5 block text-[15px] text-[#0b1f3a]">{aviso.titulo}</strong>
          {aviso.descricao ? (
            <p className="m-0 mt-1 text-[14px] leading-relaxed text-[#43536b]">{aviso.descricao}</p>
          ) : null}
          <Link href="/admin/novo/teste-irmao/avisos" className={`${linkTexto} mt-2 inline-block`}>
            Todos os avisos ›
          </Link>
        </section>
      ) : null}

      <section className="min-w-0">
        <p className={`${tag} mx-0.5 mb-2`}>Acesso rápido</p>
        <div style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }} className="grid gap-2">
          {ATALHOS.map((atalho) => (
            <Link
              key={atalho.href}
              href={atalho.href}
              className="min-w-0 rounded-2xl border border-[#e7dfca] bg-white/90 px-2 py-3 text-center text-[12.5px] font-bold text-[#0b1f3a]"
            >
              <span aria-hidden="true" className="block text-xl text-[#8a6d12]">
                {atalho.icone}
              </span>
              {atalho.rotulo}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
