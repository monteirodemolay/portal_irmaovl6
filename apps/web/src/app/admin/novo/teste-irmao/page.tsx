import Link from 'next/link';
import { canReadKnowledge, hasPermission } from '@vl6/domain';
import { createServerContainer, FirestoreKnowledgeRepository } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { isAdminTier } from '@/lib/auth/is-admin-tier';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { getUpcomingEventsForPortal } from '@/lib/agenda/get-upcoming-events';
import { splitPalavraENoticias } from '@/modules/content/lib/palavra-do-veneravel';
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
  const fotoUrl = profile?.fotoUrl ?? member?.fotoUrl ?? null;
  const grau = member ? MEMBER_DEGREE_LABELS[member.grau] : null;
  const veneravel = board?.seats.find((seat) => seat.assignment.cargo === 'veneravel_mestre');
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
    <div className="grid gap-6">
      <section className="overflow-hidden rounded-[2rem] bg-[#0b1f3a] p-6 text-white shadow-[0_24px_60px_rgba(11,31,58,0.28)] sm:p-10">
        <span className={selo}>Portal do Irmão · dados reais</span>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <FotoIrmao fotoUrl={fotoUrl} nome={nome} />
          <div className="min-w-[220px] flex-1">
            <p className="m-0 text-sm font-bold uppercase tracking-[0.18em] text-[#f3d98b]">
              {grau ?? 'Irmão da Verdadeira Luz'}
              {board ? ` · Gestão ${board.term.nome}` : ''}
            </p>
            <h1 className="font-display m-0 mt-1 text-4xl font-bold leading-tight sm:text-5xl">
              Ir. {nome}
            </h1>
            <p className="m-0 mt-2 text-base text-[#dbe4f2]">
              {veneravel
                ? `Venerável Mestre: ${veneravel.member.nomeCompleto} · Fortalecendo Laços, Construindo o Futuro`
                : 'Fortalecendo Laços, Construindo o Futuro'}
            </p>
          </div>
        </div>
        {profile?.apresentacao?.texto ? (
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-[#dbe4f2]">
            {profile.apresentacao.texto}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/palavra-do-veneravel/publicar"
            className="inline-flex min-h-12 items-center rounded-full bg-[#c9a227] px-5 font-extrabold text-[#0b1f3a]"
          >
            Palavra do Venerável
          </Link>
          <Link
            href="#agenda"
            className="inline-flex min-h-12 items-center rounded-full border border-white/40 px-5 font-extrabold text-white"
          >
            Agenda e avisos
          </Link>
          {ehAdmin ? (
            <Link
              href="/admin/novo"
              className="inline-flex min-h-12 items-center rounded-full border border-[#c9a227] px-5 font-extrabold text-[#f3d98b]"
            >
              Administração VL6 · editar
            </Link>
          ) : null}
        </div>
        {!member ? (
          <p className="mt-6 rounded-2xl bg-white/10 p-4 text-[15px] leading-relaxed text-[#dbe4f2]">
            Seu login ainda não está vinculado a um cadastro de Irmão. A
            Administração pode vincular no cadastro, sem apagar nada.
          </p>
        ) : null}
      </section>

      <section id="agenda" className="grid scroll-mt-20 gap-4 md:grid-cols-2">
        <article className={card}>
          <span className={selo}><Icone>◷</Icone>Agenda</span>
          <h2 className={`${titulo} mt-3`}>Próximas sessões e eventos</h2>
          {(events ?? []).length === 0 ? (
            <p className={vazio}>
              Nenhuma sessão ou evento futuro cadastrado. Registrar na
              Administração VL6, pelo Evento.
            </p>
          ) : (
            (events ?? []).slice(0, 4).map((event) => (
              <div key={event.id} className="mt-4 rounded-2xl bg-[#f7f1df] p-4">
                <strong className="text-[#0b1f3a]">{event.titulo}</strong>
                <p className={texto}>
                  {dataHoraBr(event.dataInicio)}
                  {event.local ? ` · ${event.local}` : ''}
                </p>
              </div>
            ))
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
        </article>
      </section>

      <section id="aniversariantes" className="grid scroll-mt-20 gap-4 md:grid-cols-2">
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

      <section className="grid gap-4 md:grid-cols-2">
        <article className={card}>
          <span className={selo}><Icone>§</Icone>Palavra do Venerável</span>
          <h2 className={`${titulo} mt-3`}>
            {palavraAtual ? palavraAtual.titulo : 'Nenhuma Palavra publicada'}
          </h2>
          {palavraAtual ? (
            <p className={texto}>
              {palavraAtual.subtitulo ?? dataBr(palavraAtual.dataPublicacao) ?? ''}
            </p>
          ) : (
            <p className={vazio}>
              Quando o Venerável publicar pelo link próprio, aparece aqui e no
              Site.
            </p>
          )}
          <Link
            href="/palavra-do-veneravel/publicar"
            className="mt-4 inline-flex min-h-12 items-center rounded-full bg-[#0b1f3a] px-5 font-extrabold text-[#f3d98b]"
          >
            Abrir a Palavra
          </Link>
        </article>

        <article className={card}>
          <span className={selo}><Icone>✎</Icone>Notícias da Loja</span>
          <h2 className={`${titulo} mt-3`}>Últimas notícias</h2>
          {noticias.length === 0 ? (
            <p className={vazio}>Nenhuma notícia publicada ainda.</p>
          ) : (
            noticias.slice(0, 3).map((noticia) => (
              <div key={noticia.id} className="mt-4 rounded-2xl bg-[#f7f1df] p-4">
                <strong className="text-[#0b1f3a]">{noticia.titulo}</strong>
                <p className={texto}>{dataBr(noticia.dataPublicacao)}</p>
              </div>
            ))
          )}
        </article>
      </section>

      <section id="perfil" className="grid scroll-mt-20 gap-4 md:grid-cols-3">
        <article className={card}>
          <span className={selo}><Icone>◎</Icone>Meu perfil</span>
          <h2 className={`${titulo} mt-3`}>Dados do cadastro</h2>
          <p className={texto}>
            {[
              grau,
              profile?.profissional?.profissao ?? member?.profissao,
              profile?.profissional?.empresa ?? member?.empresa,
              profile?.informacoesPessoais?.cidadeExibicao,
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
        </article>
        <article className={card}>
          <span className={selo}><Icone>★</Icone>Honrarias</span>
          <h2 className={`${titulo} mt-3`}>Galeria de Honra</h2>
          {(honors ?? []).length === 0 && (titles ?? []).length === 0 ? (
            <p className={vazio}>Nenhuma honraria cadastrada para este Irmão ainda.</p>
          ) : (
            <ul className="mt-3 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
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
        </article>
        <article className={card}>
          <span className={selo}><Icone>△</Icone>Gestão vigente</span>
          <h2 className={`${titulo} mt-3`}>{board ? board.term.nome : 'Sem Gestão ativa'}</h2>
          {board ? (
            <ul className="mt-3 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
              {board.seats.slice(0, 5).map((seat) => (
                <li key={`${seat.assignment.cargo}-${seat.member.id}`}>
                  {seat.member.nomeCompleto}
                </li>
              ))}
            </ul>
          ) : (
            <p className={vazio}>Gestão vigente não encontrada no cadastro.</p>
          )}
        </article>
      </section>

      <section id="caminho" className={`${card} scroll-mt-20`}>
        <span className={selo}><Icone>➤</Icone>Caminho na Loja</span>
        <h2 className={`${titulo} mt-3`}>Tudo vinculado ao perfil</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {[
            ['Iniciação', dataBr(trajetoria?.dataIniciacao ?? profile?.dataIniciacao)],
            ['Elevação', dataBr(trajetoria?.dataElevacao)],
            ['Exaltação', dataBr(trajetoria?.dataExaltacao)],
            [
              'Cargos e comissões',
              trajetoria && trajetoria.cargos.length + trajetoria.comissoes.length > 0
                ? `${trajetoria.cargos.length} cargo(s) e ${trajetoria.comissoes.length} comissão(ões) no histórico`
                : null,
            ],
          ].map(([nomeEtapa, detalhe]) => (
            <div key={nomeEtapa} className="rounded-2xl border border-[#e7dfca] p-4">
              <strong className="text-[#0b1f3a]">{nomeEtapa}</strong>
              <p className={texto}>{detalhe ?? 'Ainda não cadastrado no Banco de Dados.'}</p>
            </div>
          ))}
        </div>
        {(profile?.irmaosGemeos ?? []).length > 0 ? (
          <div className="mt-5 rounded-2xl bg-[#f7f1df] p-4">
            <strong className="text-[#0b1f3a]"><Icone>∞</Icone>Irmãos Gêmeos</strong>
            <ul className="mt-2 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
              {(profile?.irmaosGemeos ?? []).map((grupo) => (
                <li key={`${grupo.tipo}-${grupo.data.toISOString()}`}>
                  {grupo.colegas.map((colega) => colega.nomeCompleto).join(', ')}
                  {` · mesma cerimônia em ${dataBr(grupo.data)}`}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {(profile?.memoriaFotografica ?? []).length > 0 ? (
          <p className={texto}>
            <Icone>▦</Icone>
            {`${profile?.memoriaFotografica?.length} fotografia(s) do Acervo com este Irmão identificado, vinculadas ao perfil.`}
          </p>
        ) : null}
      </section>

      <section id="negocios" className="grid scroll-mt-20 gap-4 md:grid-cols-2">
        <article className={card}>
          <span className={selo}><Icone>▣</Icone>Meus Negócios</span>
          <h2 className={`${titulo} mt-3`}>Empresa e vínculo profissional</h2>
          {negocios.length === 0 ? (
            <p className={vazio}>
              Nenhuma empresa publicada no perfil. Cadastrar, editar e remover
              em Meus Negócios, sem apagar a história.
            </p>
          ) : (
            negocios.map((negocio) => (
              <div key={negocio.id} className="mt-4 rounded-2xl bg-[#f7f1df] p-4">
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
        </article>

        <article id="biblioteca" className={`${card} scroll-mt-20`}>
          <span className={selo}><Icone>▤</Icone>Biblioteca e Conhecimento</span>
          <h2 className={`${titulo} mt-3`}>Livros e formação</h2>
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
          <Link
            href="/cripta/minhas-cartas"
            className="mt-4 inline-flex min-h-12 items-center rounded-full border border-[#0b1f3a] px-5 font-extrabold text-[#0b1f3a]"
          >
            <Icone>✉</Icone>Minhas cartas
          </Link>
          <p className={texto}>Cartas pessoais ficam guardadas na área fechada da Cripta, só o autor vê.</p>
        </article>
      </section>

      <section id="familia" className="grid scroll-mt-20 gap-4 md:grid-cols-2">
        <article className={card}>
          <span className={selo}><Icone>♡</Icone>Família e legado</span>
          <h2 className={`${titulo} mt-3`}>Vínculos que contam a história</h2>
          {familiaItens.length === 0 && !profile?.conjuge && (profile?.filhos ?? []).length === 0 ? (
            <p className={vazio}>
              Nenhum vínculo de família visível cadastrado. Vincular na
              Administração ou em Família e Legado, só o que estiver confirmado.
            </p>
          ) : (
            <ul className="mt-3 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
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
        </article>

        <article className="rounded-3xl border border-[#c9a227]/50 bg-[#0b1f3a] p-5 text-white shadow-[0_18px_45px_rgba(11,31,58,0.18)]">
          <span className={selo}><Icone>✦</Icone>In Memoriam</span>
          <h2 className="font-display mt-3 text-2xl font-bold leading-tight">
            Memória preservada, sem acesso
          </h2>
          {(falecidos?.items ?? []).length === 0 ? (
            <p className="mt-2 text-[15px] leading-relaxed text-[#dbe4f2]">
              Nenhum Irmão falecido cadastrado com essa situação no Banco de
              Dados.
            </p>
          ) : (
            <ul className="mt-3 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#dbe4f2]">
              {(falecidos?.items ?? []).slice(0, 8).map((falecido) => (
                <li key={falecido.id}>
                  {falecido.nomeCompleto}
                  {falecido.dataFalecimento
                    ? ` · falecimento em ${dataBr(falecido.dataFalecimento)}`
                    : ''}
                  {falecido.empresa
                    ? ` · empresa histórica: ${falecido.empresa}`
                    : ''}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[15px] leading-relaxed text-[#dbe4f2]">
            Irmão falecido tem o acesso convertido em In Memoriam: login
            desativado, sem área logada e sem notificação. A empresa permanece
            somente como registro histórico, para verificação do passado.
          </p>
        </article>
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
