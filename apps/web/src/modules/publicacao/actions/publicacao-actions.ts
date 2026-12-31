'use server';

import { revalidatePath } from 'next/cache';
import {
  hasPermission,
  requirePermission,
  type DestinosDoAcontecimento,
  type Event,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { newsSchema, parseBrazilDateTimeLocal, type PermissionKey } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';
import { syncNewsToPublicPortal } from '@/lib/content/wix-public-sync';
import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
import { enderecoPublicoDaMidia } from '@/modules/archive/lib/endereco-publico-da-midia';
import {
  destinosNoAr,
  ficaEmRascunho,
  fraseDosDestinos,
  normalizarDestinos,
  principal,
} from '../lib/destinos';
import { trocarFotosDaNoticia } from '../lib/relato';
import { linhaDoAcontecimento, type LinhaDoAcontecimento } from '../lib/linha';
import {
  carregarConteudoDoAcontecimento,
  gravarPublicacaoDoAcontecimento,
  publicarAcontecimento,
} from '../lib/publicar-acontecimento';

export interface ResultadoPublicacao {
  error: string | null;
  success?: string;
}

const NAO_ENCONTRADO = 'Acontecimento não encontrado.';

async function acontecimentoDaSessao(eventId: string) {
  const { authContext: ctx } = await requireSession();
  requirePermission(ctx, 'event:read');
  requirePermission(ctx, 'event:update');
  const container = createServerContainer();
  const event = await container.repositories.event.findById(eventId);
  const valido = event && event.tenantId === ctx.tenantId && !event.deletedAt;
  return { ctx, container, event: valido ? event : null };
}

function atualizarTelas(eventId: string) {
  for (const path of [
    '/dashboard',
    '/agenda',
    '/avisos',
    '/noticias',
    `/acervo/eventos/${eventId}`,
    '/acervo/linha-do-tempo',
    '/admin/conteudo/agenda',
    '/admin/conteudo/avisos',
    '/admin/conteudo/noticias',
    '/admin/publicacoes',
    '/admin/novo',
    '/admin/novo/publicar',
    `/admin/publicacoes/${eventId}`,
  ])
    revalidatePath(path);
  invalidarSitePublico();
}

/** Cada lugar mantém a permissão que sempre teve; só cobra a do que vai mudar. */
function permissoesQueFaltam(
  antes: DestinosDoAcontecimento,
  depois: DestinosDoAcontecimento,
  temAviso: boolean,
): Array<[PermissionKey, string]> {
  const precisa: Array<[PermissionKey, string]> = [];
  if (antes.noticia !== depois.noticia) precisa.push(['news:publish', 'publicar notícias']);
  if (depois.noticia && antes.site !== depois.site)
    precisa.push(['news:update', 'mudar a notícia no Site']);
  if (!antes.acervo && depois.acervo) precisa.push(['archiveItem:publish', 'publicar no Acervo']);
  if (antes.aviso !== depois.aviso) {
    precisa.push(['announcement:publish', 'publicar avisos']);
    if (!temAviso) precisa.push(['announcement:create', 'criar avisos']);
  }
  return precisa;
}

/**
 * "Publicar agora" e "Agendar", a única saída da ficha. `quando` vazio
 * publica já; com data e hora (fuso da Loja), guarda para sair sozinho.
 */
export async function publicarAcontecimentoAction(
  eventId: string,
  escolhas: DestinosDoAcontecimento,
  quando: string | null,
): Promise<ResultadoPublicacao> {
  const { ctx, container, event } = await acontecimentoDaSessao(eventId);
  if (!event) return { error: NAO_ENCONTRADO };

  const conteudo = await carregarConteudoDoAcontecimento(container, ctx.tenantId, eventId);
  const news = principal(conteudo.noticias);
  const aviso = principal(conteudo.avisos);
  const antes = destinosNoAr({ event, news, aviso, acervo: conteudo.acervo });
  const depois = normalizarDestinos(escolhas);
  // O Acervo já publicado não sai por aqui: retirar é pela própria memória.
  depois.acervo ||= antes.acervo;

  const barrada = permissoesQueFaltam(antes, depois, Boolean(aviso)).find(
    ([permissao]) => !hasPermission(ctx, permissao),
  );
  if (barrada) return { error: `Seu perfil não pode ${barrada[1]}.` };
  if (depois.noticia && !news)
    return { error: 'Escreva o relato em "Contar como foi" antes de publicar a notícia.' };
  if (depois.acervo && conteudo.acervo.length === 0)
    return { error: 'Envie as fotos ou os arquivos antes de publicar no Acervo.' };

  if (quando) {
    const para = parseBrazilDateTimeLocal(quando);
    if (Number.isNaN(para.getTime()) || para.getTime() <= Date.now())
      return { error: 'Escolha uma data e hora no futuro.' };
    if (ficaEmRascunho(depois)) return { error: 'Escolha pelo menos um lugar para agendar.' };
    try {
      await gravarPublicacaoDoAcontecimento(container, ctx, eventId, {
        agendamentoPublicacao: {
          para: para.toISOString(),
          destinos: depois,
          porUid: ctx.uid,
          iniciadoEm: null,
          erro: null,
        },
      });
    } catch {
      return { error: 'Não foi possível agendar. Tente novamente.' };
    }
    atualizarTelas(eventId);
    return { error: null, success: 'Publicação agendada.' };
  }

  const { erros } = await publicarAcontecimento(container, ctx, event, depois);
  atualizarTelas(eventId);
  if (erros.length > 0) {
    return { error: `Parte da publicação não saiu. ${erros.join(' ')} O restante foi salvo.` };
  }
  return {
    error: null,
    success: ficaEmRascunho(depois)
      ? 'Voltou a ser rascunho. Só a Gestão vê.'
      : `Publicado. ${fraseDosDestinos(depois)}`,
  };
}

/** Desiste da publicação marcada; o que já está no ar não muda. */
export async function cancelarAgendamentoAction(eventId: string): Promise<ResultadoPublicacao> {
  const { ctx, container, event } = await acontecimentoDaSessao(eventId);
  if (!event) return { error: NAO_ENCONTRADO };
  try {
    await gravarPublicacaoDoAcontecimento(container, ctx, eventId, { agendamentoPublicacao: null });
  } catch {
    return { error: 'Não foi possível cancelar. Tente novamente.' };
  }
  atualizarTelas(eventId);
  return { error: null, success: 'Agendamento cancelado.' };
}

/** Lista completa para a busca da porta, carregada só quando alguém procura. */
export async function listarAcontecimentosAction(): Promise<{
  linhas: LinhaDoAcontecimento[];
  gestoes: Array<{ id: string; nome: string }>;
}> {
  const { authContext: ctx } = await requireSession();
  requirePermission(ctx, 'event:read');
  const container = createServerContainer();
  const eventos: Event[] = [];
  let cursor: string | undefined;
  do {
    const page = await container.useCases.listAllEvents.execute(ctx, { limit: 300, cursor });
    eventos.push(...page.items);
    cursor = page.hasMore ? (page.nextCursor ?? undefined) : undefined;
  } while (cursor);
  const gestoes = await container.repositories.boardTerm.listByTenant(ctx.tenantId);
  const usadas = new Set(eventos.map((event) => event.boardTermId));
  return {
    linhas: eventos
      .filter((event) => event.tipo !== 'aniversario')
      .map((event) => linhaDoAcontecimento(event)),
    gestoes: gestoes
      .filter((gestao) => usadas.has(gestao.id))
      .map((gestao) => ({ id: gestao.id, nome: gestao.nome })),
  };
}

/**
 * As mesmas fotos do Acervo na notícia, sem novo envio. A lista recebida é a
 * escolha completa: o que ficou de fora sai da matéria e continua no Acervo.
 */
export async function escolherFotosDaNoticiaAction(
  eventId: string,
  archiveItemId: string,
  mediaIds: string[],
): Promise<ResultadoPublicacao> {
  const { authContext: ctx } = await requireSession();
  requirePermission(ctx, 'event:read');
  requirePermission(ctx, 'news:update');
  const container = createServerContainer();
  const conteudo = await carregarConteudoDoAcontecimento(container, ctx.tenantId, eventId);
  const news = principal(conteudo.noticias);
  const item = conteudo.acervo.find((candidato) => candidato.id === archiveItemId);
  if (!news || !item) return { error: 'Escreva o relato e envie as fotos primeiro.' };

  const fotos = (await container.repositories.archiveMedia.findByArchiveItemId(item.id))
    .filter((media) => !media.deletedAt && media.mediaType === 'foto')
    .sort((a, b) => a.order - b.order);
  const enderecos = new Map<string, string>();
  await Promise.all(
    fotos.map(async (foto) => {
      const asset = await container.repositories.mediaAsset.findById(foto.mediaAssetId);
      const url = enderecoPublicoDaMidia(foto, asset);
      if (url) enderecos.set(foto.id, url);
    }),
  );
  const doAcontecimento = [...enderecos.values()];
  const escolhidas = fotos.filter((foto) => mediaIds.includes(foto.id) && enderecos.has(foto.id));
  const urls = escolhidas.map((foto) => enderecos.get(foto.id)!);
  const capa = escolhidas.find((foto) => foto.isCover) ?? escolhidas[0];
  const capaPropria =
    news.imagemCapaUrl && !doAcontecimento.includes(news.imagemCapaUrl) ? news.imagemCapaUrl : null;

  const result = await container.useCases.updateNews.execute(
    ctx,
    news.id,
    newsSchema.parse({
      ...news,
      conteudoHtml: trocarFotosDaNoticia(news.conteudoHtml, doAcontecimento, urls),
      conteudoPublicoHtml: news.conteudoPublicoHtml?.trim()
        ? trocarFotosDaNoticia(news.conteudoPublicoHtml, doAcontecimento, urls)
        : null,
      imagemCapaUrl: capaPropria ?? (capa ? enderecos.get(capa.id)! : null),
    }),
  );
  if (!result.ok) return { error: result.error.message };
  if (news.publicado) await syncNewsToPublicPortal(container, news.id).catch(() => undefined);
  atualizarTelas(eventId);
  return {
    error: null,
    success: urls.length ? 'Fotos escolhidas para a notícia.' : 'Fotos retiradas da notícia.',
  };
}
