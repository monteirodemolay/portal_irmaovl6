import { loadIrmaosComPagina } from '@/modules/public-home/lib/load-public-biographies';
import { ACCESS_LEVEL_LABELS, EVENT_KIND_LABELS } from '@vl6/shared';
import Link from '@/components/link';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { updateWorkspaceEventAction } from '@/modules/agenda/actions/agenda-actions';
import { EventForm } from '@/modules/agenda/components/event-form';
import { EventFormExperience } from '@/modules/agenda/components/event-form-experience';
import { loadEventLocationOptions } from '@/modules/agenda/lib/load-event-locations';
import {
  resolveArchiveItem,
  type ResolvedArchiveItem,
} from '@/modules/archive/lib/resolve-archive-item';
import { EditarDados } from '@/modules/publicacao/components/editar-dados';
import { FotosEArquivos } from '@/modules/publicacao/components/fotos-e-arquivos';
import { OndeSai } from '@/modules/publicacao/components/onde-sai';
import {
  AberturaDaFicha,
  BlocosDaFicha,
  Parte,
} from '@/modules/publicacao/components/partes-da-ficha';
import { RelatoForm } from '@/modules/publicacao/components/relato-form';
import { Situacao } from '@/modules/publicacao/components/situacao';
import { contarArquivos } from '@/modules/publicacao/lib/arquivos';
import { carregarFicha } from '@/modules/publicacao/lib/carregar-ficha';
import { destinosNoAr, principal } from '@/modules/publicacao/lib/destinos';
import { textoDoRelato, urlsDaGaleria } from '@/modules/publicacao/lib/relato';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ficha do acontecimento · Gestão VL6' };

const TAMANHO_DO_RESUMO = 320;

const DATA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const MAIS = [
  ['ligacoes', 'Ligações', 'Gestão, entidade, notícias, avisos e comentários'],
  ['artes', 'Artes para as redes', 'Preparar e baixar a arte da sessão'],
  ['exibicao', 'Onde aparece', 'Início, Linha do Tempo e a situação em cada tela'],
  ['unir', 'Repetir ou unir', 'Criar outro igual ou juntar arquivos repetidos'],
  ['arquivar', 'Arquivar', 'Mostra o que será afetado antes'],
] as const;

/**
 * Ficha do acontecimento: os dados, o relato, as fotos e onde sai, numa tela
 * só. No celular, uma parte de cada vez; no computador, tudo junto, com a
 * publicação sempre à vista.
 */
export default async function FichaDoAcontecimentoPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const ficha = await carregarFicha(eventId);
  const { container, ctx, event, pode, erros, noticias, avisos, acervo, midias } = ficha;
  const podeEditar = pode('event:update');
  const [locais, anexos] = await Promise.all([
    podeEditar ? ficha.carregar('Locais', () => loadEventLocationOptions(container, ctx), []) : [],
    podeEditar
      ? ficha.carregar(
          'Anexos',
          async () =>
            (
              await Promise.all(
                (event.arquivosRelacionados ?? []).map((id) =>
                  resolveArchiveItem(id, ctx, container),
                ),
              )
            ).filter((anexo): anexo is ResolvedArchiveItem => anexo !== null),
          [],
        )
      : [],
  ]);

  const news = principal(noticias);
  const aviso = principal(avisos);
  const podeEscrever = news ? pode('news:update') : pode('news:create');
  const noAr = destinosNoAr({ event, news, aviso, acervo });
  const itens = [...acervo].sort(
    (a, b) =>
      Number(b.publicacaoStatus === 'publicado') - Number(a.publicacaoStatus === 'publicado') ||
      b.updatedAt.getTime() - a.updatedAt.getTime(),
  );
  const arquivos = contarArquivos(midias.map((midia) => midia.mediaType));
  const fotos = midias.filter((midia) => midia.mediaType === 'foto');
  const dadosCompletos = Boolean(event.titulo && event.local && event.dataInicio);
  const relato = news ? textoDoRelato(news.conteudoHtml) : '';
  const resumo =
    relato.length > TAMANHO_DO_RESUMO ? `${relato.slice(0, TAMANHO_DO_RESUMO).trimEnd()}…` : relato;
  const lugares = {
    agenda: podeEditar,
    noticia: pode('news:publish'),
    site: pode('news:publish') && pode('news:update'),
    acervo: pode('archiveItem:publish'),
    aviso: pode('announcement:publish') && (Boolean(aviso) || pode('announcement:create')),
  };
  const agendamento = event.agendamentoPublicacao ?? null;
  // Rascunho já vem com o que faz sentido ligado; aviso e notificação, nunca.
  const sugestao = {
    ...noAr,
    agenda: lugares.agenda,
    noticia: noAr.noticia || (Boolean(news) && lugares.noticia),
    site: noAr.site || (Boolean(news) && lugares.site),
    acervo: noAr.acervo || (midias.length > 0 && lugares.acervo),
  };
  const capaDoAcervo = fotos.find((foto) => foto.isCover) ?? fotos[0];
  const entidade = ficha.entidades.find((item) => item.id === event.paramasonicEntityId);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header className="min-w-0">
        <Situacao rascunho={Boolean(event.rascunho)} />
        <h1 className="vl6-titulo-tela mt-2">{event.titulo}</h1>
        <p className={`${ui.texto} mt-1 first-letter:uppercase`}>{DATA.format(event.dataInicio)}</p>
      </header>

      {erros.length > 0 ? (
        <p role="alert" className="m-0 rounded-2xl bg-[#f3ead0] p-4 text-sm text-[#665008]">
          Não foi possível carregar: {erros.join(', ')}. O resto continua disponível e nada foi
          apagado. Recarregue antes de publicar.
        </p>
      ) : null}

      <BlocosDaFicha
        blocos={[
          {
            parte: 'dados',
            texto: [EVENT_KIND_LABELS[event.tipo], event.local].filter(Boolean).join(', '),
            acao: podeEditar ? 'Editar' : 'Ver',
            feito: dadosCompletos,
          },
          {
            parte: 'relato',
            texto: news ? news.titulo : 'Um relato só. Ele vira a notícia e o texto do WhatsApp',
            acao: news ? 'Editar' : 'Escrever',
            feito: Boolean(news),
          },
          {
            parte: 'fotos',
            texto: arquivos || 'Fotos, vídeos, áudios e documentos, todos de uma vez',
            acao: arquivos ? 'Ver' : 'Enviar',
            feito: Boolean(arquivos),
          },
          {
            parte: 'onde-sai',
            texto: 'Agenda, Notícias, Site, Acervo, aviso, WhatsApp e artes',
            acao: 'Escolher',
            feito: !event.rascunho,
          },
        ]}
      />

      <div className="grid min-w-0 items-start gap-5 lg:!grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Parte nome="dados">
            <EditarDados
              incompleto={!dadosCompletos}
              resumo={[
                { nome: 'Tipo', valor: EVENT_KIND_LABELS[event.tipo] ?? event.tipo },
                { nome: 'Data e hora', valor: DATA.format(event.dataInicio) },
                { nome: 'Local', valor: event.local || 'Não informado' },
                { nome: 'Quem vê', valor: ACCESS_LEVEL_LABELS[event.nivelAcesso] ?? 'Irmãos' },
                ...(ficha.gestao ? [{ nome: 'Gestão', valor: ficha.gestao.nome }] : []),
                ...(entidade ? [{ nome: 'Entidade', valor: entidade.shortName }] : []),
              ]}
            >
              {podeEditar ? (
                <EventFormExperience>
                  <EventForm
                    event={event}
                    locations={locais}
                    canCreateLocation={pode('event:create')}
                    action={updateWorkspaceEventAction.bind(null, eventId)}
                    initialAttachments={anexos}
                    paramasonicEntities={ficha.entidades.map((e) => ({
                      id: e.id,
                      label: e.unitNumber ? `${e.shortName} nº ${e.unitNumber}` : e.shortName,
                    }))}
                  />
                </EventFormExperience>
              ) : null}
            </EditarDados>
          </Parte>

          <Parte nome="relato">
            <div className={ui.cartao}>
              <h2 className={ui.subtitulo}>Contar como foi</h2>
              {podeEscrever ? (
                <RelatoForm
                  key={news?.id ?? 'novo'}
                  eventId={eventId}
                  tituloDoAcontecimento={event.titulo}
                  news={news ?? undefined}
                  irmaosComPagina={await loadIrmaosComPagina()}
                />
              ) : (
                <p className={`${ui.texto} mt-3 whitespace-pre-line`}>
                  {relato || 'Ainda não há relato.'}
                </p>
              )}
              {noticias.length > 1 ? (
                <p className="m-0 mt-4 text-sm text-[#43536b]">
                  Este acontecimento tem outras {noticias.length - 1}{' '}
                  {noticias.length === 2 ? 'notícia' : 'notícias'}.{' '}
                  <Link
                    href={`/admin/publicacoes/${eventId}/mais#ligacoes`}
                    className="font-bold underline"
                  >
                    Ver em Ligações
                  </Link>
                </p>
              ) : null}
            </div>
          </Parte>

          <Parte nome="fotos">
            <div className={ui.cartao}>
              <h2 className={ui.subtitulo}>Fotos e arquivos</h2>
              {pode('archiveItem:create') ? (
                <FotosEArquivos
                  eventId={eventId}
                  itens={itens.map((item) => ({
                    id: item.id,
                    titulo: item.titulo,
                    publicado: item.publicacaoStatus === 'publicado',
                  }))}
                  noticiaId={news && pode('news:update') ? news.id : null}
                  fotosDaNoticia={news ? urlsDaGaleria(news.conteudoHtml) : []}
                  podeEnviar={pode('archiveMedia:create')}
                />
              ) : (
                <p className={`${ui.texto} mt-3`}>{arquivos || 'Ainda não há arquivos.'}</p>
              )}
            </div>
          </Parte>
        </div>

        <div className="min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          <OndeSai
            eventId={eventId}
            tituloDaNoticia={news?.titulo ?? null}
            resumoDoRelato={resumo}
            destaques={news?.subtitulo ?? null}
            capaUrl={
              news?.imagemCapaUrl ??
              (capaDoAcervo ? `/api/archive-media/${capaDoAcervo.id}?track=0` : null)
            }
            whatsapp={{
              titulo: news?.titulo ?? event.titulo,
              data: event.dataInicio.toISOString(),
              local: event.local ?? '',
              relato: relato || (event.descricao ?? ''),
              destaques: news?.subtitulo ?? null,
              gestao: ficha.gestao?.nome ?? null,
            }}
            slug={news?.slug ?? null}
            arquivos={arquivos}
            fotosSemPessoas={fotos.filter((f) => !f.pessoasIdentificadas?.length).length}
            dadosCompletos={dadosCompletos}
            rascunho={Boolean(event.rascunho)}
            noAr={noAr}
            escolha={agendamento?.destinos ?? (event.rascunho ? sugestao : noAr)}
            avisoTitulo={aviso?.titulo ?? null}
            arquivosNovos={
              noAr.acervo ? midias.filter((m) => m.publicacaoStatus !== 'publicado').length : 0
            }
            agendamento={
              agendamento ? { para: agendamento.para, erro: agendamento.erro ?? null } : null
            }
            acervoAgendado={acervo
              .filter((item) => item.publicarEm && item.publicacaoStatus !== 'publicado')
              .map((item) => ({
                id: item.id,
                titulo: item.titulo,
                para: item.publicarEm!.toISOString(),
              }))}
            pode={lugares}
            podePublicar={podeEditar}
          />
        </div>
      </div>

      <AberturaDaFicha>
        <div className={ui.cartao}>
          <h2 className={ui.subtitulo}>Mais</h2>
          <ul className="m-0 mt-3 list-none p-0">
            {MAIS.filter(([chave]) => chave !== 'arquivar' || pode('event:delete')).map(
              ([chave, nome, texto]) => (
                <li key={chave} className="border-t border-[#efe8d6]">
                  <Link
                    href={`/admin/publicacoes/${eventId}/mais#${chave}`}
                    className="flex min-h-14 items-center gap-3 py-3 hover:bg-[#fbf7ec]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className={ui.linkTitulo}>{nome}</span>
                      <span className="block text-sm text-[#43536b]">{texto}</span>
                    </span>
                    <span aria-hidden="true" className="text-xl text-[#7d6210]">
                      ›
                    </span>
                  </Link>
                </li>
              ),
            )}
          </ul>
        </div>
      </AberturaDaFicha>
    </div>
  );
}
