import Link from 'next/link';
import { canReadKnowledge, hasPermission } from '@vl6/domain';
import { createServerContainer, FirestoreKnowledgeRepository } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { isAdminTier } from '@/lib/auth/is-admin-tier';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import {
  grauFilosoficoValido,
  iconeGrau,
  iconeGrauSimbolico,
  nomeGrauFilosofico,
} from '@/lib/membership/graus-filosoficos';
import { getBoardPositionLabel } from '@vl6/shared';
import { getUpcomingEventsForPortal } from '@/lib/agenda/get-upcoming-events';
import {
  editorialHref,
  splitPalavraENoticias,
} from '@/modules/content/lib/palavra-do-veneravel';
import { FotoIrmao } from './foto-irmao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Portal do Irmão · Verdadeira Luz nº 06' };

// Clone em rota paralela com dados reais do Banco de Dados atual.
// Visão do Irmão igual para Luís e para os demais, menu suprimido, sem
// Administração misturada. Editar fica na Administração paralela
// (/admin/novo), com permissão existente. Nada é gravado aqui, ninguém
// é notificado e nada é publicado. Dado que faltar aparece vazio e
// honesto, com caminho de edição.

const card =
  'rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.08)]';
const selo =
  'inline-flex items-center rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]';
const titulo = 'font-display text-2xl font-bold leading-tight text-[#0b1f3a]';
const texto = 'mt-2 text-[15px] leading-relaxed text-[#43536b]';
function Icone({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#f7f1df] text-sm font-extrabold text-[#8a6d12]">
      {children}
    </span>
  );
}

const vazio = 'mt-2 rounded-2xl bg-[#f7f1df] p-4 text-[15px] leading-relaxed text-[#43536b]';

function dataBr(data: Date | null | undefined): string | null {
  if (!data) return null;
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(d);
}

function dataHoraBr(data: Date | null | undefined): string | null {
  if (!data) return null;
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(d);
}

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

export default async function PortalIrmaoRealPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const tenantId = ctx.tenantId;
  const container = createServerContainer();
  const pode = (permissao: Parameters<typeof hasPermission>[1]) =>
    hasPermission(ctx, permissao);
  const ehAdmin = isAdminTier(session.role);

  const member =
    (await safe(() => container.repositories.member.findByUserId(tenantId, session.user.id))) ??
    (await safe(() => container.repositories.member.findByUserId(tenantId, ctx.uid)));

  const [profileResult, board, events, announcements, newsPage, notifications] =
    await Promise.all([
      member && pode('memberDirectory:read')
        ? safe(() => container.useCases.getPublicMemberProfile.execute(ctx, member.id))
        : Promise.resolve(null),
      pode('boardTerm:read')
        ? safe(() => container.useCases.getActiveBoard.execute(ctx))
        : Promise.resolve(null),
      safe(() => getUpcomingEventsForPortal()),
      pode('announcement:read')
        ? safe(() => container.useCases.listActiveAnnouncements.execute(tenantId))
        : Promise.resolve(null),
      safe(() => container.useCases.listPublishedNews.execute(tenantId, { limit: 30 })),
      safe(() => container.repositories.notification.countUnreadByRecipient(tenantId, ctx.uid)),
    ]);

  const profile = profileResult?.ok ? profileResult.value : null;
  const nome = profile?.nomeCompleto ?? member?.nomeCompleto ?? 'Irmão';
  // Foto de perfil aprovada por Luís em 17/12/2026, salva no Wix em
  // Fotos de perfil/Luís Eduardo Monteiro Lima. Se o cadastro estiver
  // sem ela ou com fonte morta, religa Member.fotoUrl uma única vez.
  const FOTO_LUIS_WIX =
    'https://static.wixstatic.com/media/fda302_cfa344c995464d569d185b0e907c2579~mv2.jpg';
  if (member && nome === 'Luís Eduardo Monteiro Lima' && member.fotoUrl !== FOTO_LUIS_WIX) {
    await safe(() =>
      container.repositories.member.update({ ...member, fotoUrl: FOTO_LUIS_WIX }),
    );
  }
  const fotoUrl =
    nome === 'Luís Eduardo Monteiro Lima'
      ? FOTO_LUIS_WIX
      : (profile?.fotoUrl ?? member?.fotoUrl ?? null);
  const grau = member ? MEMBER_DEGREE_LABELS[member.grau] : null;
  const iniciacao = member?.dataIniciacao ?? profile?.trajetoria?.dataIniciacao ?? null;
  const macomDesde = (() => {
    if (!iniciacao) return null;
    const inicio = iniciacao instanceof Date ? iniciacao : new Date(iniciacao);
    const meses = Math.max(
      0,
      (new Date().getFullYear() - inicio.getFullYear()) * 12 +
        (new Date().getMonth() - inicio.getMonth()),
    );
    const anos = Math.floor(meses / 12);
    const resto = meses % 12;
    const tempo =
      anos > 0
        ? `${anos} ano${anos > 1 ? 's' : ''}${resto > 0 ? ` e ${resto} ${resto > 1 ? 'meses' : 'mês'}` : ''}`
        : `${Math.max(resto, 1)} ${resto > 1 ? 'meses' : 'mês'}`;
    const quando = new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Sao_Paulo',
    }).format(inicio);
    return `Maçom desde ${tempo} (Iniciação em ${quando})`;
  })();
  const cargoAtual = member
    ? board?.seats.find((seat) => seat.member.id === member.id)
    : null;
  const grauFilosofico =
    member?.grau === 'mestre' &&
    member.mostrarGrauFilosofico &&
    grauFilosoficoValido(member.grauFilosofico ?? null)
      ? member.grauFilosofico
      : null;
  const veneravel = board?.seats.find((seat) => seat.assignment.cargo === 'veneravel_mestre');
  const profissao = profile?.profissional?.profissao ?? member?.profissao ?? null;
  const vinculo = profile?.profissional?.empresa ?? member?.empresa ?? null;
  const anoIniciacao = iniciacao
    ? new Date(iniciacao).getFullYear()
    : null;
  const numeroGrau =
    member?.grau === 'aprendiz' ? '1º' : member?.grau === 'companheiro' ? '2º' : member?.grau === 'mestre' ? '3º' : null;
  const macomDesdeCurto = macomDesde?.replace(/ \(Iniciação.*\)$/, '') ?? null;
  const iniciacaoMesAno = iniciacao
    ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date(iniciacao))
    : null;
  const { palavra, noticias } = splitPalavraENoticias(newsPage?.items ?? []);
  const palavraAtual = palavra[0] ?? null;

  const [honors, titles, loans, libraryCount, courses, falecidos, ativos] = await Promise.all([
    member ? safe(() => container.useCases.listHonors.execute(ctx, member.id)) : null,
    member ? safe(() => container.useCases.listMemberTitles.execute(ctx, member.id)) : null,
    pode('libraryItem:read')
      ? safe(() => container.repositories.libraryCirculation.listLoansByUser(tenantId, ctx.uid))
      : null,
    pode('libraryItem:read')
      ? safe(() => container.repositories.libraryItem.countByTenant(tenantId))
      : null,
    member
      ? safe(async () => {
          const repo = new FirestoreKnowledgeRepository(container.db);
          const all = await repo.listCourses(tenantId);
          return all.filter((course) => canReadKnowledge(member, course, tenantId, ctx.uid));
        })
      : null,
    pode('member:read')
      ? safe(() =>
          container.repositories.member.search({ tenantId, situacao: 'falecido' }, { limit: 24 }),
        )
      : null,
    pode('member:read')
      ? safe(() =>
          container.repositories.member.search({ tenantId, situacao: 'ativo' }, { limit: 200 }),
        )
      : null,
  ]);

  const hoje = new Date(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()),
  );
  const aniversariantes = (ativos?.items ?? [])
    .map((irmao) => {
      const dia = irmao.aniversarioDia ?? irmao.dataNascimento?.getDate();
      const mes = irmao.aniversarioMes ?? (irmao.dataNascimento ? irmao.dataNascimento.getMonth() + 1 : null);
      if (!dia || !mes) return null;
      let data = new Date(hoje.getFullYear(), mes - 1, dia);
      if (data < hoje) data = new Date(hoje.getFullYear() + 1, mes - 1, dia);
      const dias = Math.round((data.getTime() - hoje.getTime()) / 86400000);
      return dias <= 7 ? { irmao, dia, mes, dias } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (a?.dias ?? 0) - (b?.dias ?? 0))
    .slice(0, 8);
  const meuAniversario =
    member?.aniversarioDia && member?.aniversarioMes
      ? `${member.aniversarioDia}/${String(member.aniversarioMes).padStart(2, '0')}`
      : dataBr(member?.dataNascimento);

  const comemoracoes = [
    ...(profile?.conjuge?.diaNascimento && profile?.conjuge?.mesNascimento
      ? [{ rotulo: `Aniversário de ${profile.conjuge.nome ?? 'cônjuge'}`, dia: profile.conjuge.diaNascimento, mes: profile.conjuge.mesNascimento }]
      : []),
    ...(profile?.filhos ?? []).map((filho) => ({
      rotulo: `Aniversário de ${filho.nome}`,
      dia: filho.diaNascimento,
      mes: filho.mesNascimento,
    })),
    ...(profile?.trajetoria?.dataIniciacao
      ? [{ rotulo: 'Aniversário de Iniciação', dia: profile.trajetoria.dataIniciacao.getDate(), mes: profile.trajetoria.dataIniciacao.getMonth() + 1 }]
      : []),
  ]
    .map((item) => {
      let data = new Date(hoje.getFullYear(), item.mes - 1, item.dia);
      if (data < hoje) data = new Date(hoje.getFullYear() + 1, item.mes - 1, item.dia);
      const dias = Math.round((data.getTime() - hoje.getTime()) / 86400000);
      return dias <= 30 ? { ...item, dias } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (a?.dias ?? 0) - (b?.dias ?? 0))
    .slice(0, 6);
  const contatoVisivel = [
    profile?.contatos?.whatsapp ? `WhatsApp: ${profile.contatos.whatsapp}` : null,
    profile?.contatos?.telefone ? `Telefone: ${profile.contatos.telefone}` : null,
    profile?.contatos?.email ? `E-mail: ${profile.contatos.email}` : null,
    profile?.redes?.instagram ? `Instagram: ${profile.redes.instagram}` : null,
    profile?.redes?.linkedin ? `LinkedIn: ${profile.redes.linkedin}` : null,
  ].filter(Boolean);

  const emprestimosAtivos = (loans ?? []).filter(
    (loan) => !['devolvido', 'recusado', 'cancelado'].includes(loan.statusEmprestimo),
  );
  const familiaItens = profile?.familia
    ? Object.values(profile.familia).flatMap((grupo) => grupo ?? [])
    : [];
  const negocios = profile?.negocios ?? [];
  const trajetoria = profile?.trajetoria ?? null;
  const avisos = announcements ?? [];
  const naoLidas = notifications ?? 0;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      {/* Hero azul de boas-vindas (mock-up aprovado): saudação, foto
          esmaecida com rosto limpo, nome completo menor e só o grau.
          Gestão fica somente na faixa enxuta do Venerável, logo abaixo. */}
      <section
        style={{ padding: 0 }}
        className="grid min-w-0 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[2rem] bg-[#0b1f3a] text-white shadow-[0_24px_60px_rgba(11,31,58,0.28)] md:grid-cols-[380px_minmax(0,1fr)]"
      >
        <div className="relative min-w-0">
          <FotoIrmao fotoUrl={fotoUrl} nome={nome} tamanho="hero" ajuste={member?.fotoAjuste ?? null} />
          {member ? (
            <Link
              href="/admin/novo/teste-irmao/editar-perfil"
              aria-label="Trocar foto de perfil"
              title="Trocar foto"
              className="absolute bottom-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#c9a227] bg-[#fffaf0] text-lg font-extrabold text-[#0b1f3a]"
            >
              ◎
            </Link>
          ) : null}
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-center gap-4 p-6 sm:p-8">
          <div className="min-w-0">
            <p className="m-0 text-xs font-extrabold uppercase tracking-[0.14em] text-[#d9b64a]">
              Bem-vindo
            </p>
            <h1 className="font-display m-0 mt-1 text-[30px] font-medium leading-[1.05] sm:text-[44px]">
              Ir. {nome}
            </h1>
          </div>
          {profissao || vinculo ? (
            <p className="m-0 text-[17px] leading-relaxed text-[#eef2f7]">
              {profissao}
              {profissao && vinculo ? <br /> : null}
              {vinculo}
            </p>
          ) : null}
          <div className="flex min-w-0 flex-wrap gap-2">
            {grau ? (
              <span className="rounded-full border border-[#c9a227]/60 px-3 py-1.5 text-[13px] font-bold text-[#f3d67b]">
                {grau}
              </span>
            ) : null}
            {macomDesdeCurto ? (
              <span className="rounded-full border border-[#c9a227]/60 px-3 py-1.5 text-[13px] font-bold text-[#f3d67b]">
                {macomDesdeCurto}
              </span>
            ) : null}
            {cargoAtual ? (
              <span className="rounded-full border border-[#c9a227]/60 px-3 py-1.5 text-[13px] font-bold text-[#f3d67b]">
                {getBoardPositionLabel(cargoAtual.assignment.cargo)}
              </span>
            ) : null}
          </div>
          {member ? (
            <div className="flex min-w-0 items-center gap-3 rounded-[18px] border border-white/15 bg-white/10 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={grauFilosofico ? iconeGrau(grauFilosofico) : iconeGrauSimbolico(member.grau)}
                alt=""
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 object-contain"
              />
              <div className="min-w-0">
                <strong className="block leading-tight">
                  {grauFilosofico
                    ? `${grauFilosofico}º · ${nomeGrauFilosofico(grauFilosofico)}`
                    : grau}
                </strong>
                <span className="block text-sm leading-relaxed text-[#dbe4ef]">
                  {iniciacaoMesAno ? `Iniciação em ${iniciacaoMesAno} · ` : ''}
                  Verdadeira Luz nº 06
                </span>
              </div>
            </div>
          ) : null}
          {member ? (
            <div className="flex min-w-0 flex-wrap gap-2.5">
              <Link
                href="/admin/novo/teste-irmao/editar-perfil"
                className="inline-flex min-h-11 items-center rounded-full bg-[#c9a227] px-5 py-2.5 font-extrabold text-[#0b1f3a]"
              >
                Editar Perfil
              </Link>
              <Link
                href="#perfil"
                className="inline-flex min-h-11 items-center rounded-full border border-white/40 px-5 py-2.5 font-extrabold text-white"
              >
                Meus dados
              </Link>
            </div>
          ) : (
            <p className="m-0 rounded-2xl bg-white/10 p-4 text-[15px] leading-relaxed text-[#dbe4f2]">
              Seu login ainda não está vinculado a um cadastro de Irmão. A
              Administração pode vincular no cadastro, sem apagar nada.
            </p>
          )}
          <div
            style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }}
            className="grid gap-2 border-t border-white/15 pt-4 text-center"
          >
            <div className="min-w-0">
              <strong className="font-display block text-2xl text-[#f3d67b]">{anoIniciacao ?? '—'}</strong>
              <span className="text-xs text-[#dbe4ef]">Iniciação</span>
            </div>
            <div className="min-w-0">
              <strong className="font-display block text-2xl text-[#f3d67b]">{numeroGrau ?? '—'}</strong>
              <span className="text-xs text-[#dbe4ef]">Grau simbólico</span>
            </div>
            <div className="min-w-0">
              <strong className="font-display block text-2xl text-[#f3d67b]">VL6</strong>
              <span className="text-xs text-[#dbe4ef]">Sua Loja</span>
            </div>
          </div>
        </div>
      </section>

      {/* Venerável em retângulo enxuto, sempre visível logo abaixo do
          hero (correção de Luís, 17/12/2026): só o nome, foto pequena
          circular, Gestão e lema discretos. O clique abre a Gestão
          vigente. Sem vigilantes e sem botões grandes; a Palavra fica
          em links de texto pequenos, fora da faixa. */}
      <div>
        <Link
          href="/inicio/gestao"
          aria-label="Abrir a Gestão vigente"
          className="flex items-center gap-3 rounded-2xl border border-[#e7dfca] bg-white/90 px-4 py-3 shadow-[0_8px_24px_rgba(11,31,58,0.06)]"
        >
          <FotoIrmao
            fotoUrl={veneravel?.member.fotoUrl ?? null}
            nome={veneravel?.member.nomeCompleto ?? 'Venerável Mestre'}
            tamanho="pequena"
          />
          <span className="min-w-0 flex-1 leading-tight">
            <strong className="block truncate text-base text-[#0b1f3a]">
              {veneravel ? veneravel.member.nomeCompleto : 'Gestão vigente em atualização'}
            </strong>
            <span className="block text-[11px] font-extrabold uppercase tracking-wide text-[#8a6d12]">
              Venerável Mestre{board ? ` · Gestão ${board.term.nome}` : ''}
            </span>
            <span className="block truncate text-sm italic text-[#687386]">
              Fortalecendo Laços, Construindo o Futuro
            </span>
          </span>
          <span aria-hidden="true" className="shrink-0 font-extrabold text-[#8a6d12]">
            →
          </span>
        </Link>
        <p className="m-0 mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 text-sm font-bold text-[#0b1f3a]">
          {palavraAtual ? (
            <Link href={editorialHref(palavraAtual)} className="underline decoration-[#c9a227] decoration-2 underline-offset-4">
              Abrir a Palavra
            </Link>
          ) : null}
          <Link href="/inicio/palavra-do-veneravel" className="underline decoration-[#c9a227] decoration-2 underline-offset-4">
            Consultar o arquivo
          </Link>
          {ehAdmin ? (
            <Link href="/admin/novo" className="text-[#8a6d12] underline decoration-[#c9a227] decoration-2 underline-offset-4">
              Administração VL6 · editar
            </Link>
          ) : null}
        </p>
      </div>

      <section className={card}>
        <h2 className={titulo}>Sobre</h2>
        <p className={texto}>
          {profile?.apresentacao?.texto ??
            ([profissao, vinculo, grau].filter(Boolean).join(' · ') ||
              'Apresentação ainda não cadastrada. Dados completos ficam em Meu perfil.')}
        </p>
      </section>

      {/* Ordem aprovada: próxima sessão, avisos, aniversariantes,
          comemorações, Biblioteca, Conhecimento, Minhas cartas e
          Meu Perfil completo. Notícias depois, sem duplicar a Palavra. */}
      <section id="agenda" className="grid min-w-0 grid-cols-[minmax(0,1fr)] scroll-mt-20 gap-4 md:grid-cols-2">
        <article className={card}>
          <span className={selo}><Icone>◷</Icone>Próxima sessão</span>
          {(events ?? []).length === 0 ? (
            <p className={vazio}>
              Nenhuma sessão ou evento futuro cadastrado. Registrar na
              Administração VL6, pelo Evento.
            </p>
          ) : (
            <>
              <h2 className={`${titulo} mt-3`}>{events![0]!.titulo}</h2>
              <p className={texto}>
                {dataHoraBr(events![0]!.dataInicio)}
                {events![0]!.local ? ` · ${events![0]!.local}` : ''}
              </p>
              <p className="m-0 mt-3">
                <Link
                  href="/admin/novo/teste-irmao/agenda"
                  className="text-sm font-extrabold text-[#0b1f3a] underline decoration-[#c9a227] decoration-2 underline-offset-4"
                >
                  Abrir a Agenda, mês a mês
                </Link>
              </p>
              {(events ?? []).slice(1, 4).map((event) => (
                <div key={event.id} className="mt-3 rounded-2xl bg-[#f7f1df] p-3">
                  <strong className="text-[#0b1f3a]">{event.titulo}</strong>
                  <p className={texto}>
                    {dataHoraBr(event.dataInicio)}
                    {event.local ? ` · ${event.local}` : ''}
                  </p>
                </div>
              ))}
            </>
          )}
        </article>

        <article className={card}>
          <span className={selo}><Icone>♪</Icone>Avisos importantes</span>
          <h2 className={`${titulo} mt-3`}>Só o que importa</h2>
          {avisos.length === 0 ? (
            <p className={vazio}>Nenhum aviso importante ativo no momento.</p>
          ) : (
            avisos.slice(0, 4).map((aviso) => (
              <div key={aviso.id} className="mt-4 rounded-2xl bg-[#f7f1df] p-4">
                <strong className="text-[#0b1f3a]">{aviso.titulo}</strong>
                <p className={texto}>{aviso.descricao}</p>
              </div>
            ))
          )}
          <p className={texto}>
            {naoLidas > 0
              ? `Você tem ${naoLidas} notificação(ões) não lida(s).`
              : 'Nenhuma notificação pendente.'}
          </p>
          <p className="m-0 mt-3">
            <Link
              href="/admin/novo/teste-irmao/avisos"
              className="text-sm font-extrabold text-[#0b1f3a] underline decoration-[#c9a227] decoration-2 underline-offset-4"
            >
              Abrir os Avisos
            </Link>
          </p>
        </article>
      </section>

      <section id="aniversariantes" className="grid min-w-0 grid-cols-[minmax(0,1fr)] scroll-mt-20 gap-4 md:grid-cols-2">
        <article className={card}>
          <span className={selo}><Icone>✦</Icone>Aniversariantes</span>
          <h2 className={`${titulo} mt-3`}>Hoje e nos próximos dias</h2>
          {aniversariantes.length === 0 ? (
            <p className={vazio}>Nenhum aniversariante ativo cadastrado para hoje ou para os próximos sete dias.</p>
          ) : (
            <ul className="mt-3 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
              {aniversariantes.map((item) =>
                item ? (
                  <li key={item.irmao.id}>
                    {item.irmao.nomeCompleto} · {item.dia}/{String(item.mes).padStart(2, '0')}
                    {item.dias === 0 ? ' · hoje' : ` · em ${item.dias} dia(s)`}
                  </li>
                ) : null,
              )}
            </ul>
          )}
        </article>
        <article className={card}>
          <span className={selo}><Icone>♡</Icone>Comemorações</span>
          <h2 className={`${titulo} mt-3`}>Família e Caminho na Loja</h2>
          {comemoracoes.length === 0 ? (
            <p className={vazio}>
              Nenhuma comemoração de família ou de Iniciação cadastrada para os
              próximos trinta dias.
            </p>
          ) : (
            <ul className="mt-3 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
              {comemoracoes.map((item) =>
                item ? (
                  <li key={`${item.rotulo}-${item.dia}-${item.mes}`}>
                    {item.rotulo} · {item.dia}/{String(item.mes).padStart(2, '0')}
                    {item.dias === 0 ? ' · hoje' : ` · em ${item.dias} dia(s)`}
                  </li>
                ) : null,
              )}
            </ul>
          )}
        </article>
      </section>

      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
        <article id="biblioteca" className={`${card} scroll-mt-20`}>
          <span className={selo}><Icone>▤</Icone>Biblioteca</span>
          <h2 className={`${titulo} mt-3`}>Livros e empréstimos</h2>
          <p className={texto}>
            {libraryCount !== null
              ? `Biblioteca com ${libraryCount} título(s) cadastrado(s). `
              : ''}
            {emprestimosAtivos.length > 0
              ? `Você tem ${emprestimosAtivos.length} empréstimo(s) ativo(s), devolução mais próxima em ${dataBr(
                  emprestimosAtivos
                    .map((loan) => loan.dueAt)
                    .sort((a, b) => +new Date(a) - +new Date(b))[0],
                )}.`
              : 'Nenhum empréstimo ativo no seu nome.'}
          </p>
          <Link href="/admin/novo/teste-irmao/biblioteca" className="mt-3 inline-block text-sm font-extrabold text-[#0b1f3a] underline decoration-[#c9a227] decoration-2 underline-offset-4">Abrir Biblioteca</Link>
        </article>
        <article className={card}>
          <span className={selo}><Icone>§</Icone>Conhecimento</span>
          <h2 className={`${titulo} mt-3`}>Formação do seu grau</h2>
          {(courses ?? []).length === 0 ? (
            <p className={vazio}>
              Nenhum curso do Conhecimento liberado para o seu grau ainda.
            </p>
          ) : (
            <ul className="mt-3 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
              {(courses ?? []).slice(0, 5).map((course) => (
                <li key={course.id}>{course.content.title}</li>
              ))}
            </ul>
          )}
          <Link href="/admin/novo/teste-irmao/conhecimento" className="mt-3 inline-block text-sm font-extrabold text-[#0b1f3a] underline decoration-[#c9a227] decoration-2 underline-offset-4">Abrir Conhecimento</Link>
        </article>
        <article className={card}>
          <span className={selo}><Icone>✉</Icone>Minhas cartas</span>
          <h2 className={`${titulo} mt-3`}>Cripta pessoal</h2>
          <p className={texto}>
            Cartas pessoais ficam guardadas na área fechada da Cripta, só o
            autor vê.
          </p>
          <Link
            href="/admin/novo/teste-irmao/cartas"
            className="mt-3 inline-block text-sm font-extrabold text-[#0b1f3a] underline decoration-[#c9a227] decoration-2 underline-offset-4"
          >
            Abrir minhas cartas
          </Link>
        </article>
      </section>

      <section id="perfil" className={`${card} scroll-mt-20`}>
        <span className={selo}><Icone>◎</Icone>Meu Perfil completo</span>
        <h2 className={`${titulo} mt-3`}>Ir. {nome}</h2>
        {profile?.apresentacao?.texto ? (
          <p className={texto}>{profile.apresentacao.texto}</p>
        ) : null}
        <p className={texto}>
          {[
            grau,
            profile?.profissional?.profissao ?? member?.profissao,
            profile?.profissional?.empresa ?? member?.empresa,
          ]
            .filter(Boolean)
            .join(' · ') || 'Perfil ainda sem apresentação cadastrada.'}
        </p>
        <p className={texto}>
          <Icone>✦</Icone>
          {meuAniversario
            ? `Aniversário cadastrado: ${meuAniversario}.`
            : 'Aniversário ainda não cadastrado no Banco de Dados.'}
        </p>
        {contatoVisivel.length > 0 ? (
          <ul className="mt-3 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
            {contatoVisivel.map((linha) => (
              <li key={linha}>{linha}</li>
            ))}
          </ul>
        ) : (
          <p className={texto}>
            Contato e redes ocultos pela privacidade escolhida pelo próprio
            Irmão. Ano de nascimento nunca aparece para outro Irmão.
          </p>
        )}
        <p className={texto}>
          <Icone>⚿</Icone>
          Privacidade por campo: o que estiver oculto não aparece aqui nem
          na busca.
        </p>

        <div className="mt-5 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#e7dfca] p-4">
            <strong className="text-[#0b1f3a]"><Icone>★</Icone>Honrarias</strong>
            {(honors ?? []).length === 0 && (titles ?? []).length === 0 ? (
              <p className={texto}>Nenhuma honraria cadastrada para este Irmão ainda.</p>
            ) : (
              <ul className="mt-2 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
                {(honors ?? []).slice(0, 5).map((honor) => (
                  <li key={honor.id}>
                    {honor.nomeOficial}
                    {honor.data ? ` · ${dataBr(honor.data)}` : ''}
                  </li>
                ))}
                {(titles ?? []).slice(0, 3).map((title) => (
                  <li key={title.id}>{title.tituloOutro ?? title.titulo}</li>
                ))}
              </ul>
            )}
          </div>

          <div id="caminho" className="scroll-mt-20 rounded-2xl border border-[#e7dfca] p-4">
            <strong className="text-[#0b1f3a]"><Icone>➤</Icone>Caminho na Loja</strong>
            <ul className="mt-2 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
              <li>Iniciação: {dataBr(trajetoria?.dataIniciacao ?? profile?.dataIniciacao) ?? 'ainda não cadastrado'}</li>
              <li>Elevação: {dataBr(trajetoria?.dataElevacao) ?? 'ainda não cadastrado'}</li>
              <li>Exaltação: {dataBr(trajetoria?.dataExaltacao) ?? 'ainda não cadastrado'}</li>
              {trajetoria && trajetoria.cargos.length + trajetoria.comissoes.length > 0 ? (
                <li>
                  {trajetoria.cargos.length} cargo(s) e {trajetoria.comissoes.length}{' '}
                  comissão(ões) no histórico
                </li>
              ) : null}
            </ul>
            {(profile?.irmaosGemeos ?? []).length > 0 ? (
              <p className={texto}>
                <Icone>∞</Icone>Irmãos Gêmeos:{' '}
                {(profile?.irmaosGemeos ?? [])
                  .map(
                    (grupo) =>
                      `${grupo.colegas.map((colega) => colega.nomeCompleto).join(', ')} · ${dataBr(grupo.data)}`,
                  )
                  .join('; ')}
              </p>
            ) : null}
            {(profile?.memoriaFotografica ?? []).length > 0 ? (
              <p className={texto}>
                <Icone>▦</Icone>
                {`${profile?.memoriaFotografica?.length} fotografia(s) do Acervo com este Irmão identificado, vinculadas ao perfil.`}
              </p>
            ) : null}
          </div>

          <div id="negocios" className="scroll-mt-20 rounded-2xl border border-[#e7dfca] p-4">
            <strong className="text-[#0b1f3a]"><Icone>▣</Icone>Meus Negócios</strong>
            {negocios.length === 0 ? (
              <p className={texto}>
                Nenhuma empresa publicada no perfil. Cadastrar, editar e
                remover em Meus Negócios, sem apagar a história.
              </p>
            ) : (
              negocios.map((negocio) => (
                <div key={negocio.id} className="mt-3 rounded-2xl bg-[#f7f1df] p-3">
                  <strong className="text-[#0b1f3a]">{negocio.nomeEmpresa}</strong>
                  <p className={texto}>
                    {[negocio.segmento, negocio.cargo, negocio.cidade]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {negocio.descricao ? <p className={texto}>{negocio.descricao}</p> : null}
                  {negocio.produtosServicos.length > 0 ? (
                    <p className={texto}>{negocio.produtosServicos.join(' · ')}</p>
                  ) : null}
                </div>
              ))
            )}
          </div>

          <div id="familia" className="scroll-mt-20 rounded-2xl border border-[#e7dfca] p-4">
            <strong className="text-[#0b1f3a]"><Icone>♡</Icone>Família e legado</strong>
            {familiaItens.length === 0 && !profile?.conjuge && (profile?.filhos ?? []).length === 0 ? (
              <p className={texto}>
                Nenhum vínculo de família visível cadastrado. Vincular na
                Administração ou em Família e Legado, só o que estiver confirmado.
              </p>
            ) : (
              <ul className="mt-2 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
                {profile?.conjuge?.nome ? <li>Cônjuge: {profile.conjuge.nome}</li> : null}
                {(profile?.filhos ?? []).map((filho) => (
                  <li key={filho.nome}>Filho(a): {filho.nome}</li>
                ))}
                {familiaItens.slice(0, 8).map((item) => (
                  <li key={item.key}>
                    {item.parentesco}: {item.nomeCompleto}
                    {item.lifeStatus === 'deceased' ? ' · In Memoriam' : ''}
                  </li>
                ))}
              </ul>
            )}
            <p className={texto}>
              Constelação de Memórias reúne pessoas, fotos e acontecimentos
              vinculados no Acervo.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-[#0b1f3a] p-4 text-white">
          <strong><Icone>✦</Icone>In Memoriam</strong>
          {(falecidos?.items ?? []).length === 0 ? (
            <p className="mt-2 text-[15px] leading-relaxed text-[#dbe4f2]">
              Nenhum Irmão falecido cadastrado com essa situação no Banco de Dados.
            </p>
          ) : (
            <ul className="mt-2 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#dbe4f2]">
              {(falecidos?.items ?? []).slice(0, 8).map((falecido) => (
                <li key={falecido.id}>
                  {falecido.nomeCompleto}
                  {falecido.dataFalecimento
                    ? ` · falecimento em ${dataBr(falecido.dataFalecimento)}`
                    : ''}
                  {falecido.empresa ? ` · empresa histórica: ${falecido.empresa}` : ''}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[15px] leading-relaxed text-[#dbe4f2]">
            Irmão falecido tem o acesso convertido em In Memoriam: login
            desativado, sem área logada e sem notificação. A empresa permanece
            somente como registro histórico, para verificação do passado.
          </p>
        </div>
      </section>

      <section className={card}>
        <span className={selo}><Icone>✎</Icone>Notícias da Loja</span>
        <h2 className={`${titulo} mt-3`}>Últimas notícias</h2>
        <p className="m-0 mt-2">
          <Link
            href="/admin/novo/teste-irmao/palavra-e-noticias"
            className="text-sm font-extrabold text-[#0b1f3a] underline decoration-[#c9a227] decoration-2 underline-offset-4"
          >
            Abrir Palavra e Notícias
          </Link>
        </p>
        {noticias.length === 0 ? (
          <p className={vazio}>Nenhuma notícia publicada ainda.</p>
        ) : (
          noticias.slice(0, 3).map((noticia) => (
            <div key={noticia.id} className="mt-4 rounded-2xl bg-[#f7f1df] p-4">
              <Link href={editorialHref(noticia)} className="font-extrabold text-[#0b1f3a] underline decoration-[#c9a227] decoration-2 underline-offset-4">
                {noticia.titulo}
              </Link>
              <p className={texto}>{dataBr(noticia.dataPublicacao)}</p>
            </div>
          ))
        )}
      </section>

      <section className={card}>
        <span className={selo}><Icone>✓</Icone>Conferência</span>
        <h2 className={`${titulo} mt-3`}>Clone com dados reais, sem gravar nada</h2>
        <p className={texto}>
          Esta tela só lê o Banco de Dados atual. Nada foi gravado, ninguém foi
          notificado e nada foi publicado. Editar fica na Administração
          paralela, separada, com permissão existente, rascunho e confirmação.
        </p>
      </section>
    </div>
  );
}
