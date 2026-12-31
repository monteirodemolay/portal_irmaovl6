import Link from '@/components/link';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { archiveEventRecordAction } from '@/modules/admin/actions/event-record-actions';
import { EventDistributionControls } from '@/modules/admin/components/event-distribution-controls';
import { EventPublishStatus } from '@/modules/admin/components/event-publish-status';
import {
  WorkspaceAnnouncementEditor,
  WorkspaceArtForm,
  WorkspaceInstagramForm,
  WorkspaceLinkForm,
} from '@/modules/admin/components/publication-editors';
import { buildAnnouncementDraft } from '@/modules/admin/lib/announcement-draft';
import { resolveEventDistribution } from '@/modules/admin/lib/event-distribution';
import { PublicationArtGenerator } from '@/modules/communication/components/publication-art-generator';
import { AnnouncementReachReportCard } from '@/modules/content/components/announcement-reach-report';
import { ModerateCommentsPanel } from '@/modules/content/components/moderate-comments-panel';
import { resolveCommentAuthorNames } from '@/modules/content/lib/resolve-comment-authors';
import {
  HOME_NEWS_LIMIT,
  selectHomeEvents,
  sortHomeAnnouncements,
} from '@/modules/dashboard/lib/home-editorial-selection';
import { UnirArquivos } from '@/modules/publicacao/components/unir-arquivos';
import { contarArquivos } from '@/modules/publicacao/lib/arquivos';
import { carregarFicha } from '@/modules/publicacao/lib/carregar-ficha';
import { gruposRepetidos } from '@/modules/publicacao/lib/grupos-repetidos';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mais opções do acontecimento · Gestão VL6' };

/** Conteúdos sem acontecimento oferecidos para ligar. */
const LIMITE_PARA_LIGAR = 500;
const LINHA = 'border-t border-[#efe8d6] py-3 first:border-t-0';
const SUMARIO = 'min-h-9 cursor-pointer font-extrabold text-[#0b1f3a]';

/** O que não faz parte do caminho de todo dia, na mesma ficha do acontecimento. */
export default async function MaisDoAcontecimentoPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const ficha = await carregarFicha(eventId);
  const {
    container: c,
    ctx,
    event,
    pode,
    erros,
    carregar,
    noticias,
    avisos,
    acervo,
    midias,
  } = ficha;
  const verNoticias = pode('news:read');
  const verAvisos = pode('announcement:read');
  const artes = pode('communication:manage');

  const [
    outrasNoticias,
    outrosAvisos,
    comentarios,
    modelos,
    publicacoes,
    rascunhosDoAcervo,
    eventosDoInicio,
    noticiasDoInicio,
    avisosDoInicio,
  ] = await Promise.all([
    pode('news:update') && verNoticias
      ? carregar(
          'Notícias para ligar',
          async () =>
            (await c.useCases.listAllNews.execute(ctx, { limit: LIMITE_PARA_LIGAR })).items.filter(
              (item) => !item.eventId,
            ),
          [],
        )
      : [],
    pode('announcement:update') && verAvisos
      ? carregar(
          'Avisos para ligar',
          async () =>
            (await c.useCases.listAllAnnouncements.execute(ctx)).filter((item) => !item.eventId),
          [],
        )
      : [],
    pode('news:manage') && noticias.length > 0
      ? carregar(
          'Comentários',
          async () =>
            (await c.useCases.listPendingNewsComments.execute(ctx)).filter((comentario) =>
              noticias.some((item) => item.id === comentario.newsId),
            ),
          [],
        )
      : [],
    artes ? carregar('Modelos de arte', () => c.useCases.listArtTemplates.execute(ctx), []) : [],
    artes
      ? carregar(
          'Artes',
          async () =>
            (await c.useCases.listPublications.execute(ctx, null)).filter(
              (item) => item.sourceType === 'agenda_event' && item.sourceId === eventId,
            ),
          [],
        )
      : [],
    pode('archiveItem:delete') && acervo.some((item) => item.publicacaoStatus === 'rascunho')
      ? carregar(
          'Arquivos repetidos',
          async () =>
            (
              await c.repositories.archiveItem.findByTenant(ctx.tenantId, { limit: 100 })
            ).items.filter((item) => item.publicacaoStatus === 'rascunho'),
          [],
        )
      : [],
    carregar(
      'Agenda do Início',
      () => c.useCases.listUpcomingEvents.execute(ctx, { limit: 60 }).then((page) => page.items),
      [],
    ),
    carregar(
      'Notícias do Início',
      () =>
        c.useCases.listPublishedNews
          .execute(ctx.tenantId, { limit: HOME_NEWS_LIMIT })
          .then((page) => page.items),
      [],
    ),
    carregar(
      'Avisos do Início',
      () => c.useCases.listActiveAnnouncements.execute(ctx.tenantId),
      [],
    ),
  ]);
  const [autores, eventosDosRascunhos] = await Promise.all([
    carregar(
      'Autores dos comentários',
      () => resolveCommentAuthorNames(c, ctx.tenantId, comentarios),
      {},
    ),
    carregar(
      'Datas dos arquivos',
      () =>
        Promise.all(
          [...new Set(rascunhosDoAcervo.map((item) => item.eventId))].map((id) =>
            c.repositories.event.findById(id),
          ),
        ),
      [],
    ),
  ]);

  const grupos = gruposRepetidos(
    rascunhosDoAcervo,
    (item) =>
      eventosDosRascunhos.find((candidato) => candidato?.id === item.eventId)?.dataInicio ?? null,
    { id: eventId, data: event.dataInicio },
  );
  const doInicio = selectHomeEvents(eventosDoInicio);
  const inicioConferido = !erros.some((erro) => erro.endsWith('do Início'));
  const destinos = resolveEventDistribution({
    event,
    news: noticias,
    announcements: avisos,
    archive: acervo,
    media: midias,
    now: new Date(),
    ...(inicioConferido
      ? {
          homePlacement: {
            event: (event.tipo === 'sessao' ? doInicio.sessions : doInicio.events).some(
              (item) => item.id === eventId,
            ),
            news: noticiasDoInicio.filter((item) => item.eventId === eventId).length,
            announcements: sortHomeAnnouncements(avisosDoInicio).filter(
              (item) => item.eventId === eventId,
            ).length,
          },
        }
      : {}),
    unavailable: [
      ...erros,
      ...(erros.includes('Textos e arquivos') ? ['Notícias', 'Avisos', 'Acervo'] : []),
      ...(erros.includes('Arquivos') ? ['Mídias do Acervo'] : []),
      ...(verNoticias ? [] : ['Notícias']),
      ...(verAvisos ? [] : ['Avisos']),
    ],
  });
  const entidade = ficha.entidades.find((item) => item.id === event.paramasonicEntityId);
  const pessoas = new Set(midias.flatMap((midia) => midia.pessoasIdentificadas ?? [])).size;
  const modelosDeSessao = modelos.filter((modelo) => modelo.active && modelo.type === 'session');

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <Link
        href={`/admin/publicacoes/${eventId}`}
        className="inline-flex min-h-9 w-fit items-center text-sm font-bold text-[#7d6210]"
      >
        ‹ Voltar à ficha
      </Link>
      <header className="min-w-0">
        <h1 className="vl6-titulo-tela">Mais opções</h1>
        <p className={`${ui.texto} mt-1`}>{event.titulo}</p>
      </header>
      {erros.length > 0 ? (
        <p role="alert" className="m-0 rounded-2xl bg-[#f3ead0] p-4 text-sm text-[#665008]">
          Não foi possível carregar: {erros.join(', ')}. Nada foi apagado.
        </p>
      ) : null}

      <div id="ligacoes" className={`${ui.cartao} scroll-mt-24`}>
        <h2 className={ui.subtitulo}>Ligações</h2>
        <dl className="m-0 mt-3 text-[15px]">
          <div className={LINHA}>
            <dt className="text-xs font-bold text-[#6b5a22]">Gestão</dt>
            <dd className="m-0">
              {ficha.gestao ? (
                <Link
                  href={`/admin/pessoas/gestoes/${ficha.gestao.id}`}
                  className="inline-flex min-h-9 items-center font-bold underline"
                >
                  {ficha.gestao.nome}
                </Link>
              ) : (
                'Nenhuma Gestão cadastrada nesta data'
              )}
            </dd>
          </div>
          <div className={LINHA}>
            <dt className="text-xs font-bold text-[#6b5a22]">Entidade</dt>
            <dd className="m-0">
              {entidade
                ? entidade.unitNumber
                  ? `${entidade.shortName} nº ${entidade.unitNumber}`
                  : entidade.shortName
                : 'Loja Verdadeira Luz nº 06'}
            </dd>
          </div>
          <div className={LINHA}>
            <dt className="text-xs font-bold text-[#6b5a22]">Pessoas marcadas nas fotos</dt>
            <dd className="m-0">{pessoas}</dd>
          </div>
        </dl>

        {verNoticias ? (
          <div className="mt-4 border-t border-[#efe8d6] pt-4">
            <h3 className="m-0 mb-3 text-base font-extrabold text-[#0b1f3a]">Notícias</h3>
            {noticias.length === 0 ? (
              <p className={`${ui.texto} m-0 mt-2`}>Nenhuma notícia ligada.</p>
            ) : (
              <EventPublishStatus
                eventId={eventId}
                items={noticias.map((item) => ({
                  kind: 'news' as const,
                  id: item.id,
                  title: item.titulo,
                  published: item.publicado,
                  canPublish: pode('news:publish'),
                  href: `/admin/conteudo/noticias/${item.id}?manutencao=1`,
                }))}
              />
            )}
            {pode('news:update')
              ? noticias.map((item) => (
                  <details key={item.id} className={LINHA}>
                    <summary className={SUMARIO}>Links do Instagram: {item.titulo}</summary>
                    <WorkspaceInstagramForm eventId={eventId} news={item} />
                  </details>
                ))
              : null}
            <WorkspaceLinkForm
              eventId={eventId}
              kind="news"
              options={outrasNoticias.map((item) => ({ id: item.id, title: item.titulo }))}
            />
            {comentarios.length > 0 ? (
              <div className="mt-4">
                <h3 className="m-0 mb-3 text-base font-extrabold text-[#0b1f3a]">
                  Comentários para moderar
                </h3>
                <ModerateCommentsPanel comments={comentarios} authorNames={autores} />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {verAvisos ? (
        <div id="aviso" className={`${ui.cartao} scroll-mt-24`}>
          <h2 className={ui.subtitulo}>Aviso aos Irmãos</h2>
          <p className={`${ui.texto} m-0 mt-1`}>
            Em Onde sai, o texto do aviso é feito sozinho. Escreva aqui se quiser outro.
          </p>
          {avisos.map((aviso) => (
            <details key={aviso.id} open={avisos.length === 1} className={`${LINHA} mt-3`}>
              <summary className={SUMARIO}>
                {aviso.titulo} ({aviso.publicado ? 'Publicado' : 'Rascunho'})
              </summary>
              <div className="mt-4">
                {pode('announcement:update') ? (
                  <WorkspaceAnnouncementEditor
                    eventId={eventId}
                    title={event.titulo}
                    announcement={aviso}
                    canPublish={pode('announcement:publish')}
                  />
                ) : (
                  <p className={`${ui.texto} m-0`}>{aviso.descricao}</p>
                )}
                {aviso.publicado && pode('notification:manage') ? (
                  <div className="mt-5">
                    <AnnouncementReachReportCard announcementId={aviso.id} />
                  </div>
                ) : null}
              </div>
            </details>
          ))}
          {pode('announcement:create') ? (
            <details key={`novo-${avisos.length}`} className={`${LINHA} mt-3`}>
              <summary className={SUMARIO}>
                {avisos.length ? 'Escrever outro aviso' : 'Escrever o aviso'}
              </summary>
              <div className="mt-4">
                <WorkspaceAnnouncementEditor
                  eventId={eventId}
                  title={event.titulo}
                  canPublish={false}
                  draft={buildAnnouncementDraft(event)}
                />
              </div>
            </details>
          ) : null}
          <WorkspaceLinkForm
            eventId={eventId}
            kind="announcement"
            options={outrosAvisos.map((item) => ({ id: item.id, title: item.titulo }))}
          />
        </div>
      ) : null}

      {artes ? (
        <div id="artes" className={`${ui.cartao} scroll-mt-24`}>
          <h2 className={ui.subtitulo}>Artes para as redes</h2>
          <p className={`${ui.texto} m-0 mt-1`}>
            A arte fica pronta para baixar e postar. Nada é postado sozinho.
          </p>
          <div className="mt-4">
            {publicacoes.length === 0 ? (
              modelosDeSessao.length > 0 ? (
                <WorkspaceArtForm eventId={eventId} templates={modelosDeSessao} />
              ) : (
                <p className={`${ui.texto} m-0`}>
                  Cadastre um modelo ativo em{' '}
                  <Link href="/admin/comunicacao/modelos" className="font-bold underline">
                    Modelos de arte
                  </Link>
                  .
                </p>
              )
            ) : null}
            {publicacoes.map((publicacao) => {
              const modelo = modelos.find((item) => item.id === publicacao.templateId);
              return modelo ? (
                <PublicationArtGenerator
                  key={publicacao.id}
                  publication={publicacao}
                  template={modelo}
                />
              ) : (
                <p key={publicacao.id} role="alert" className="m-0 text-sm text-[#665008]">
                  O modelo de “{publicacao.title}” não está mais disponível.
                </p>
              );
            })}
          </div>
        </div>
      ) : null}

      <div id="exibicao" className={`${ui.cartao} scroll-mt-24`}>
        <h2 className={ui.subtitulo}>Onde aparece</h2>
        {pode('event:update') ? (
          <EventDistributionControls
            eventId={eventId}
            home={event.exibirNaTelaInicial !== false}
            timeline={event.exibirNaLinhaDoTempo !== false}
          />
        ) : null}
        <ul className="m-0 mt-4 list-none p-0">
          {destinos.map((destino) => (
            <li key={destino.name} className={LINHA}>
              <Link
                href={destino.href}
                className="flex min-h-9 flex-wrap items-baseline justify-between gap-x-4"
              >
                <span className="font-extrabold text-[#0b1f3a]">{destino.name}</span>
                <span className="text-sm font-bold text-[#7d6210]">{destino.state}</span>
              </Link>
              <p className="m-0 text-sm text-[#43536b]">{destino.rule}</p>
            </li>
          ))}
        </ul>
      </div>

      <div id="unir" className={`${ui.cartao} scroll-mt-24`}>
        <h2 className={ui.subtitulo}>Repetir ou unir</h2>
        {pode('event:create') ? (
          <Link
            href={`/admin/novo/publicar/registrar?repetir=${eventId}`}
            className={`${ui.secundario} mt-4 w-full sm:w-fit`}
          >
            Criar outro igual a este
          </Link>
        ) : null}
        {pode('archiveItem:delete') ? (
          <UnirArquivos
            grupos={grupos.map((grupo) => ({
              principal: { id: grupo.principal.id, titulo: grupo.principal.titulo },
              repetidos: grupo.repetidos.map(({ id, titulo }) => ({ id, titulo })),
            }))}
          />
        ) : null}
      </div>

      {pode('event:delete') ? (
        <div id="arquivar" className={`${ui.cartao} scroll-mt-24`}>
          <h2 className={ui.subtitulo}>Arquivar</h2>
          <p className={`${ui.texto} m-0 mt-1`}>
            Use quando o acontecimento foi registrado por engano. Ele sai do Portal. O que está
            ligado a ele não é apagado: {noticias.length}{' '}
            {noticias.length === 1 ? 'notícia' : 'notícias'}, {avisos.length}{' '}
            {avisos.length === 1 ? 'aviso' : 'avisos'}
            {midias.length > 0
              ? ` e ${contarArquivos(midias.map((midia) => midia.mediaType))}`
              : ' e nenhum arquivo'}
            .
          </p>
          <form action={archiveEventRecordAction.bind(null, eventId)} className="mt-4">
            <label className="flex min-h-9 items-start gap-3 text-sm text-[#0b1f3a]">
              <input required name="confirm" type="checkbox" className="mt-0.5 h-5 w-5" />
              Conferi o que será afetado e quero arquivar este acontecimento.
            </label>
            <button
              type="submit"
              className="mt-4 inline-flex min-h-12 items-center rounded-2xl bg-[#9f1d1d] px-5 text-[15px] font-extrabold text-white"
            >
              Arquivar acontecimento
            </button>
          </form>
        </div>
      ) : null}

      {pode('auditLog:read') ? (
        <Link
          href={`/admin/configuracoes/auditoria?modulo=events&registro=${encodeURIComponent(eventId)}`}
          className={`${ui.secundario} w-full sm:w-fit`}
        >
          Ver quem mudou este registro
        </Link>
      ) : null}
    </div>
  );
}
