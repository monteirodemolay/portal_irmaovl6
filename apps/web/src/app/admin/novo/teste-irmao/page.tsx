import Link from '@/components/link';
import { PUBLICATION_SHELF_LABELS, canViewPublicationInPortal, hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getBoardPositionLabel } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { getUpcomingEventsForPortal } from '@/lib/agenda/get-upcoming-events';
import { AttendanceButtons } from '@/modules/agenda/components/attendance-buttons';
import { editorialHref, splitPalavraENoticias } from '@/modules/content/lib/palavra-do-veneravel';
import { FotoIrmao } from './foto-irmao';
import { PublicPalavraPopup } from '@/modules/public-home/components/public-palavra-popup';
import { carregarComemoracoes, type FatoComMensagem } from '@/modules/celebracoes/carregar';
import { BotaoWhatsapp, FaixaParabens, type ItemFaixa } from '@/modules/celebracoes/componentes';
import { hojeCivil, rotuloSemana, segundaDaSemana } from '@/modules/celebracoes/semana';
import { findOwnMember } from '@/lib/membership/find-own-member';
import { publicacoesDaLoja } from '@/modules/member-publication/lib/publicacoes-da-loja';
import { PUBLICACOES_PATH } from '@/modules/member-publication/lib/publication-view';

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

const FATOS_HREF = '/admin/novo/teste-irmao/fatos-da-semana';
const perfilHref = (memberId: string) => `/admin/novo/teste-irmao/comunidade/${memberId}`;

function dataBr(civil: string): string {
  const [ano, mes, dia] = civil.split('-');
  return `${dia}/${mes}/${ano}`;
}

/** Textos da faixa de parabéns do próprio Irmão (semana toda; no dia, outra frase). */
function itensDaFaixa(fatos: FatoComMensagem[], dataIniciacao: Date | null): ItemFaixa[] {
  return fatos
    .filter((f) => f.grupo === 'proprio')
    .map((f) => {
      const ehHoje = f.momento === 'hoje';
      if (f.kind === 'iniciacao') {
        const desde = dataIniciacao
          ? ` (${dataIniciacao.toISOString().slice(0, 10).split('-').reverse().join('/')})`
          : '';
        const anos = f.anos ? `${f.anos} ${f.anos === 1 ? 'ano' : 'anos'}` : null;
        return {
          titulo: 'iniciacao',
          ehHoje,
          texto: ehHoje
            ? anos
              ? `Há ${anos} o senhor recebeu a Luz e ingressou na Maçonaria. A Augusta e Respeitável Loja Verdadeira Luz nº 6 o saúda com alegria.`
              : 'Hoje é o aniversário da sua Iniciação na Maçonaria.'
            : anos
              ? `Nesta semana o senhor completa ${anos} de Iniciação na Maçonaria${desde}, no dia ${dataBr(f.civil).slice(0, 5)}.`
              : `Nesta semana é o aniversário da sua Iniciação na Maçonaria, no dia ${dataBr(f.civil).slice(0, 5)}.`,
          mensagem: f.mensagemExclusiva ? f.mensagem : null,
          assinatura: f.assinatura,
        };
      }
      return {
        titulo: 'nascimento',
        ehHoje,
        texto: ehHoje
          ? f.anos
            ? `Hoje o senhor completa ${f.anos} anos de vida. Seus Irmãos se alegram com o senhor.`
            : 'Hoje é o seu aniversário. Seus Irmãos se alegram com o senhor.'
          : f.anos
            ? `Nesta semana o senhor completa ${f.anos} anos de vida, no dia ${dataBr(f.civil).slice(0, 5)}.`
            : `Nesta semana é o seu aniversário, no dia ${dataBr(f.civil).slice(0, 5)}.`,
        mensagem: f.mensagem,
        assinatura: f.assinatura,
      };
    });
}

const ATALHOS = [
  { href: '/admin/novo/teste-irmao/comunidade', rotulo: 'Comunidade', icone: '⚭' },
  { href: '/admin/novo/teste-irmao/biblioteca', rotulo: 'Biblioteca', icone: '❧' },
  { href: '/admin/novo/teste-irmao/conhecimento', rotulo: 'Conhecimento', icone: '✦' },
  { href: '/admin/novo/teste-irmao/memoria', rotulo: 'Memória da Loja', icone: '⌂' },
  { href: '/admin/novo/teste-irmao/publicacoes', rotulo: 'Publicações', icone: '✒' },
  { href: '/admin/novo/teste-irmao/cartas', rotulo: 'Minhas cartas', icone: '✉' },
  { href: '/business', rotulo: 'VL6 Business', icone: '◇' },
];

export default async function PortalIrmaoInicioPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const tenantId = ctx.tenantId;
  const container = createServerContainer();
  const pode = (permissao: Parameters<typeof hasPermission>[1]) => hasPermission(ctx, permissao);

  const member = await findOwnMember(session);

  const segunda = segundaDaSemana(hojeCivil());
  const [board, events, announcements, newsPage, comemoracoes] = await Promise.all([
    pode('boardTerm:read') ? safe(() => container.useCases.getActiveBoard.execute(ctx)) : null,
    safe(() => getUpcomingEventsForPortal()),
    pode('announcement:read')
      ? safe(() => container.useCases.listActiveAnnouncements.execute(tenantId))
      : null,
    safe(() => container.useCases.listPublishedNews.execute(tenantId, { limit: 12 })),
    safe(() => carregarComemoracoes(ctx, session.user.id, segunda, 7)),
  ]);

  const nome = member?.nomeCompleto ?? 'Irmão';
  const grau = member ? MEMBER_DEGREE_LABELS[member.grau] : null;
  const iniciacaoMesAno = member?.dataIniciacao
    ? new Intl.DateTimeFormat('pt-BR', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(member.dataIniciacao)
    : null;
  const cargoAtual = member ? board?.seats.find((seat) => seat.member.id === member.id) : null;
  const veneravel = board?.seats.find((seat) => seat.assignment.cargo === 'veneravel_mestre');
  const proxima = (events ?? [])[0] ?? null;
  // Botões de presença só nos eventos de presença indispensável (Luís, 19/12/2026).
  const pedePresenca = proxima?.exigeConfirmacaoPresenca === true;
  const presenca =
    proxima && member && pedePresenca
      ? await safe(() =>
          container.repositories.eventAttendance.findByEventAndMember(proxima.id, member.id),
        )
      : null;
  const palavraAtual = splitPalavraENoticias(newsPage?.items ?? []).palavra[0] ?? null;
  const aviso = (announcements ?? [])[0] ?? null;
  const fatos = comemoracoes?.fatos ?? [];
  const faixa = itensDaFaixa(fatos, member?.dataIniciacao ?? null);
  const datasSemana = fatos.filter((f) => f.grupo !== 'proprio').slice(0, 5);
  const iniciacoes = fatos.filter((f) => f.grupo === 'iniciacao');
  // Novas publicações (Luís, 21/12/2026): sem aviso a todos, só este cartão.
  const novasPublicacoes = ((await safe(() => publicacoesDaLoja(tenantId))) ?? [])
    .filter(
      (p) =>
        p.situacao === 'publicado' &&
        canViewPublicationInPortal(p, {
          memberId: member?.id ?? null,
          grau: member?.grau ?? null,
          podeModerar: false,
        }),
    )
    .sort((a, b) => (b.publicadoEm?.getTime() ?? 0) - (a.publicadoEm?.getTime() ?? 0))
    .slice(0, 3);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5 sm:gap-4">
      {faixa.length > 0 && comemoracoes ? (
        <FaixaParabens
          nome={nome.split(' ')[0] ?? nome}
          semana={segunda}
          hoje={comemoracoes.hoje}
          rotuloSemana={rotuloSemana(segunda)}
          itens={faixa}
        />
      ) : null}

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
              href="/admin/novo/teste-irmao/meu-perfil?editar=identificacao"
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
          href="/admin/novo/teste-irmao/meu-perfil?editar=pessoais"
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
            {member && pedePresenca ? (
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
          Ver a Agenda ›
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
            <PublicPalavraPopup
              variante="portal"
              titulo={palavraAtual.titulo}
              conteudoHtml={palavraAtual.conteudoHtml}
              excerpt={palavraAtual.subtitulo ?? ''}
              href={editorialHref(palavraAtual)}
              anterioresHref="/palavra-do-veneravel"
              veneravelNome={veneravel?.member.nomeCompleto ?? 'Venerável Mestre'}
              gestaoNome={board?.term.nome ?? null}
              fotoUrl={veneravel?.member.fotoUrl ?? palavraAtual.imagemCapaUrl}
              dataLabel={
                palavraAtual.dataPublicacao
                  ? new Intl.DateTimeFormat('pt-BR').format(new Date(palavraAtual.dataPublicacao))
                  : ''
              }
            />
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
            <Link href={FATOS_HREF} className="text-[12.5px] font-extrabold text-[#8a6d12]">
              Ver os fatos da semana ›
            </Link>
          </div>
          <p className="m-0 mt-1 text-[12px] text-[#687386]">
            Segunda a domingo, {rotuloSemana(segunda)}
          </p>
          <ul className="m-0 mt-2 list-none p-0">
            {datasSemana.map((fato) => (
              <li
                key={`${fato.chave}-${fato.civil}`}
                className={`flex min-w-0 items-center gap-3 border-b border-[#f0ead9] py-2 last:border-b-0 ${fato.momento === 'passou' ? 'opacity-80' : ''} ${fato.momento === 'hoje' ? '-mx-2 rounded-xl bg-[#fbf6e6] px-2' : ''}`}
              >
                <span className="w-11 shrink-0 text-center leading-none">
                  <strong className="font-display block text-[22px] text-[#0b1f3a]">
                    {fato.dia}
                  </strong>
                  <span className="text-[10px] font-extrabold text-[#8a6d12]">
                    {MESES[fato.mes - 1]}
                  </span>
                </span>
                <span className="min-w-0 flex-1 text-[14px]">
                  <Link
                    href={perfilHref(fato.memberId)}
                    className="block break-words font-bold leading-snug text-[#0b1f3a]"
                  >
                    {fato.kind === 'nascimento' || fato.kind === 'iniciacao'
                      ? `Ir. ${fato.nome}`
                      : fato.nome}
                  </Link>
                  <span className="block text-[12px] text-[#5b6676]">
                    {fato.kind === 'nascimento' && fato.anos
                      ? `Aniversário · ${fato.detalhe}`
                      : fato.detalhe}{' '}
                    · {fato.quando}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {iniciacoes.length > 0 ? (
        <section className="min-w-0 rounded-2xl border-2 border-[#c9a227] bg-white/90 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#8a6d12"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
            </svg>
            <p className={`${tag} flex-1`}>Aniversários de Iniciação</p>
          </div>
          <p className="font-display m-0 mt-1.5 text-[17px] italic text-[#43536b]">
            Irmãos que nesta semana completam mais um ano na Sublime Ordem
          </p>
          <ul className="m-0 mt-3 flex list-none flex-col gap-2.5 p-0">
            {iniciacoes.map((fato) => (
              <li
                key={`${fato.chave}-${fato.civil}`}
                className={`flex min-w-0 items-center gap-3 ${fato.momento === 'passou' ? 'opacity-80' : ''}`}
              >
                <Link
                  href={perfilHref(fato.memberId)}
                  aria-label={`Abrir perfil do Ir. ${fato.nome}`}
                  className="shrink-0"
                >
                  <FotoIrmao fotoUrl={fato.fotoUrl} nome={fato.nome} tamanho="pequena" />
                </Link>
                <span className="min-w-0 flex-1">
                  <Link
                    href={perfilHref(fato.memberId)}
                    className="block break-words text-[14.5px] font-extrabold leading-snug text-[#0b1f3a]"
                  >
                    Ir. {fato.nome}
                  </Link>
                  <span className="text-[12.5px] text-[#43536b]">
                    <strong className="text-[#8a6d12]">
                      {fato.anos
                        ? `${fato.anos} ${fato.anos === 1 ? 'ano' : 'anos'}`
                        : 'Aniversário'}
                    </strong>
                    {fato.anos ? ' de Iniciação' : ' de Iniciação'} · {fato.quando}
                  </span>
                </span>
                {fato.whatsappVisivel ? (
                  <BotaoWhatsapp
                    numero={fato.whatsappIrmao}
                    rotulo={`Parabenizar o Ir. ${fato.nome} pelo WhatsApp`}
                    texto={`Meu Irmão ${fato.nome.split(' ')[0]}, parabéns pelos ${fato.anos ?? ''} anos de Iniciação na Maçonaria! Que a Luz recebida continue a guiar os seus passos. Tríplice e fraternal abraço.`.replace(
                      'pelos  anos',
                      'pelo aniversário',
                    )}
                  />
                ) : null}
              </li>
            ))}
          </ul>
          <Link href={FATOS_HREF} className={`${linkTexto} mt-3 inline-block`}>
            Ver os fatos da semana ›
          </Link>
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

      {novasPublicacoes.length > 0 ? (
        <section className={card}>
          <p className={tag}>Novas publicações</p>
          <ul className="m-0 mt-2 grid list-none gap-2 p-0">
            {novasPublicacoes.map((p) => (
              <li key={p.id} className="min-w-0">
                <Link
                  href={`${PUBLICACOES_PATH}/${p.id}`}
                  className="block text-[15px] font-bold text-[#0b1f3a]"
                >
                  {p.titulo}
                </Link>
                <span className="text-[13px] text-[#5b6472]">
                  {PUBLICATION_SHELF_LABELS[p.estante]}
                </span>
              </li>
            ))}
          </ul>
          <Link href={PUBLICACOES_PATH} className={`${linkTexto} mt-2 inline-block`}>
            Todas as publicações ›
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
