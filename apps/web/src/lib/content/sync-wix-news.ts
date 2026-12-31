import 'server-only';

import { PALAVRA_DO_VENERAVEL_CATEGORIA, type AuthContext, type News } from '@vl6/domain';
import type { createServerContainer } from '@vl6/infra';
import { importNewsFromUrl } from './import-news-from-url';
import { listWixCategoryPosts, type WixCategoryPost } from './wix-public-sync';
import {
  isWixNewsItem,
  isWixPalavraItem,
  normalizeWixPostUrl,
  parseWixBlogFeed,
  WIX_BLOG_FEED_URL,
  WIX_NEWS_CATEGORY,
  type WixFeedItem,
} from './wix-blog-feed';

type ServerContainer = ReturnType<typeof createServerContainer>;

const FETCH_TIMEOUT_MS = 15_000;
const PAGE_SIZE = 500;
const MAX_NEWS = 3000;
/** Mesma janela do RSS antigo: só as matérias mais recentes são conferidas. */
const RECENT_NEWS_LIMIT = 20;
const SOURCE_URL_REGEX = /(?:Importado de|Fonte original:)\s*<a href="([^"]+)"/;

export interface WixNewsSyncReport {
  feedItems: number;
  newsItems: number;
  /** Total de Palavras encontradas (API do Wix completa + RSS), sem duplicar. */
  palavraItems: number;
  palavraAlreadyInPortal: number;
  palavraImported: number;
  alreadyInPortal: number;
  imported: Array<{ newsId: string; titulo: string; url: string; publicado: boolean }>;
  errors: Array<{ url: string; titulo: string; message: string }>;
}

export type FetchFeed = () => Promise<string>;
export type FetchPalavras = () => Promise<WixCategoryPost[] | null>;

export async function fetchWixBlogFeed(): Promise<string> {
  const response = await fetch(WIX_BLOG_FEED_URL, {
    headers: { accept: 'application/rss+xml, application/xml;q=0.9, */*;q=0.1' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Feed do site VL6 respondeu ${response.status}`);
  }
  return response.text();
}

/**
 * Matérias recentes de Notícias. Vêm da API do Wix, porque o RSS público
 * deixou de existir quando www.vl6.com.br passou a ser servido pelo Portal.
 * Sem chave configurada, tenta o RSS.
 */
export async function fetchWixRecentNews(
  listPosts: typeof listWixCategoryPosts = listWixCategoryPosts,
): Promise<WixFeedItem[]> {
  const posts = await listPosts('Notícias');
  if (!posts) return parseWixBlogFeed(await fetchWixBlogFeed());
  return posts.slice(-RECENT_NEWS_LIMIT).map((post) => {
    const publishedAt = post.firstPublishedDate ? new Date(post.firstPublishedDate) : null;
    return {
      title: post.title,
      link: `https://www.vl6.com.br/post/${post.slug}`,
      categories: [WIX_NEWS_CATEGORY],
      publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
      wixPostId: post.id,
    };
  });
}

async function loadNews(
  load: (page: {
    cursor?: string;
    limit: number;
  }) => Promise<{ items: News[]; nextCursor?: string | null }>,
): Promise<News[]> {
  const items: News[] = [];
  let cursor: string | undefined;
  while (items.length < MAX_NEWS) {
    const page = await load({ cursor, limit: PAGE_SIZE });
    items.push(...page.items);
    if (!page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return items;
}

/**
 * Links de origem de todas as notícias do Portal, inclusive as excluídas:
 * uma matéria que o Administrador apagou de propósito não volta sozinha.
 */
async function loadKnownSourceUrls(
  container: ServerContainer,
  tenantId: string,
): Promise<Set<string>> {
  const repository = container.repositories.news;
  const [active, concluded] = await Promise.all([
    loadNews((page) => repository.listAll(tenantId, page)),
    loadNews((page) => repository.listConcluded(tenantId, page)),
  ]);
  const known = new Set<string>();
  for (const news of [...active, ...concluded]) {
    const match = news.conteudoHtml?.match(SOURCE_URL_REGEX);
    if (match?.[1]) {
      const normalized = normalizeWixPostUrl(match[1].replace(/&amp;/g, '&'));
      if (normalized) known.add(normalized);
    }
    // Anti-laço Portal → Wix → Portal: matéria que nasceu no Portal e foi
    // publicada no Wix pelo sincronizador nunca volta como notícia nova.
    if (news.wixPostUrl) {
      const normalized = normalizeWixPostUrl(news.wixPostUrl);
      if (normalized) known.add(normalized);
    }
    if (news.wixPostId) known.add(`wix-post-id:${news.wixPostId}`);
  }
  return known;
}

export interface SyncWixNewsOptions {
  /** Leitura do RSS no lugar da API; usada em testes. */
  fetchFeed?: FetchFeed;
  /** Lista completa das Palavras pela API do Wix; substituível em testes. */
  fetchPalavras?: FetchPalavras;
  /**
   * Link de uma matéria avisada pelo próprio Wix (automação "post
   * publicado"). É tratado antes do feed, porque o feed pode demorar alguns
   * minutos para incluir a matéria recém-publicada. A editoria é resolvida
   * pelo padrão do endereço: Palavra do Venerável entra na categoria
   * própria, nunca misturada com Notícias.
   */
  postUrl?: string | null;
  /** ID do post avisado pelo Wix, para o anti-laço por `wixPostId`. */
  postId?: string | null;
  /**
   * Espera antes de importar matéria avisada que o feed ainda não lista,
   * para o sincronizador Portal → Wix terminar de gravar `wixPostId` e
   * `wixPostUrl` quando a matéria nasceu no Portal. Substituível em testes.
   */
  waitBeforeWebhookImport?: () => Promise<void>;
}

const WEBHOOK_SETTLE_MS = 5_000;

function isVl6PostUrl(normalized: string): boolean {
  return normalized.startsWith('vl6.com.br/post/');
}

/**
 * Quando o aviso do Wix chega antes de a matéria aparecer no feed, a
 * categoria ainda não é conhecida; o endereço padrão da Palavra
 * (`/post/palavra-do-venerável-DD-MM-AAAA`, com ou sem acento) a identifica.
 */
function looksLikePalavraDoVeneravel(normalized: string): boolean {
  const semAcento = normalized.normalize('NFD').replace(/\p{M}/gu, '');
  return semAcento.startsWith('vl6.com.br/post/palavra-do-veneravel');
}

/**
 * Sincroniza as notícias do blog do site institucional (Wix) com o Portal,
 * sem cron próprio: é chamada pelo aviso da automação do Wix
 * (`/api/integrations/wix/blog-post-published`), pelo cron diário já
 * existente `reconcile-news-archive` (rede de segurança) e pelo botão
 * "Buscar agora". Lê o blog pela API do Wix, separa as categorias "Notícias" e
 * "Palavra do Venerável" e importa cada uma na sua editoria, pela mesma
 * rotina da importação manual, toda matéria cujo link
 * ainda não aparece como "Fonte original" de alguma notícia do Portal
 * (inclusive as excluídas, que não voltam) nem como `wixPostUrl` de matéria
 * que o próprio Portal publicou no Wix (anti-laço). Em seguida publica pela mesma
 * regra do botão Publicar (`PublishNewsUseCase`), decisão do Administrador
 * em 15/12/2026: o que sai no site sai também no Portal, sem revisão. Se a
 * publicação falhar, a matéria fica como rascunho e o erro entra no
 * relatório.
 */
export async function syncWixNews(
  container: ServerContainer,
  authContext: AuthContext,
  options: SyncWixNewsOptions = {},
): Promise<WixNewsSyncReport> {
  const known = await loadKnownSourceUrls(container, authContext.tenantId);
  const report: WixNewsSyncReport = {
    feedItems: 0,
    newsItems: 0,
    palavraItems: 0,
    palavraAlreadyInPortal: 0,
    palavraImported: 0,
    alreadyInPortal: 0,
    imported: [],
    errors: [],
  };

  async function importAndPublish(
    link: string,
    fallbackTitle: string,
    categoria: string,
    wixPostId?: string,
  ): Promise<void> {
    const ehPalavra = categoria === PALAVRA_DO_VENERAVEL_CATEGORIA;
    const normalized = normalizeWixPostUrl(link);
    if (!normalized || !isVl6PostUrl(normalized)) {
      report.errors.push({ url: link, titulo: fallbackTitle, message: 'Link inválido.' });
      return;
    }
    if (known.has(normalized) || (wixPostId && known.has(`wix-post-id:${wixPostId}`))) {
      report.alreadyInPortal += 1;
      if (ehPalavra) report.palavraAlreadyInPortal += 1;
      return;
    }

    let url = link;
    try {
      url = decodeURI(link);
    } catch {
      url = link;
    }

    const result = await importNewsFromUrl(container, authContext, url, { categoria });
    if (!result.ok || !result.newsId) {
      report.errors.push({
        url,
        titulo: result.titulo ?? fallbackTitle,
        message: result.error ?? 'Falha ao importar.',
      });
      return;
    }

    known.add(normalized);
    if (wixPostId) known.add(`wix-post-id:${wixPostId}`);
    if (ehPalavra) report.palavraImported += 1;
    const titulo = result.titulo ?? fallbackTitle;
    const published = await container.useCases.publishNews.execute(
      authContext,
      result.newsId,
      true,
    );
    report.imported.push({ newsId: result.newsId, titulo, url, publicado: published.ok });
    if (!published.ok) {
      report.errors.push({
        url,
        titulo,
        message: `Importada como rascunho, mas não foi publicada: ${published.error.message}`,
      });
    }
  }

  const feed = options.fetchFeed
    ? parseWixBlogFeed(await options.fetchFeed())
    : await fetchWixRecentNews();
  const newsItems = feed.filter(isWixNewsItem);
  // O RSS só traz os posts mais recentes do blog todo: as Palavras antigas
  // ficavam de fora. A lista completa vem da API do Wix, paginada por
  // categoria, e é mesclada com o RSS sem duplicar (mesma URL normalizada).
  // Sem chave ou com a API fora do ar, vale o RSS e o erro fica registrado.
  const palavraByUrl = new Map<string, { item: WixFeedItem; wixPostId?: string }>();
  for (const item of feed.filter(isWixPalavraItem)) {
    const normalized = normalizeWixPostUrl(item.link);
    if (normalized) palavraByUrl.set(normalized, { item });
  }
  try {
    const fetchPalavras =
      options.fetchPalavras ?? (() => listWixCategoryPosts('Palavra do Venerável'));
    const todasPalavras = await fetchPalavras();
    for (const post of todasPalavras ?? []) {
      const link = `https://www.vl6.com.br/post/${post.slug}`;
      const normalized = normalizeWixPostUrl(link);
      if (!normalized || palavraByUrl.has(normalized)) continue;
      const publishedAt = post.firstPublishedDate ? new Date(post.firstPublishedDate) : null;
      palavraByUrl.set(normalized, {
        wixPostId: post.id,
        item: {
          title: post.title,
          link,
          categories: ['Palavra do Venerável'],
          publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
        },
      });
    }
  } catch (error) {
    report.errors.push({
      url: 'https://www.vl6.com.br/blog/categories/palavra-do-veneravel',
      titulo: 'Palavra do Venerável',
      message: `Não foi possível listar todas as Palavras no Wix: ${
        error instanceof Error ? error.message : String(error)
      }`,
    });
  }
  const palavraEntries = [...palavraByUrl.values()];
  report.feedItems = feed.length;
  report.newsItems = newsItems.length;
  report.palavraItems = palavraEntries.length;

  // O aviso do Wix vem para toda matéria publicada no blog, de qualquer
  // categoria. Se o feed já a lista, vale a categoria do feed (o laço abaixo
  // cuida dela). Se ainda não lista, importa na hora, com a editoria
  // resolvida pelo endereço: Palavra do Venerável na categoria própria.
  if (options.postUrl) {
    const postNormalized = normalizeWixPostUrl(options.postUrl);
    const inFeed =
      feed.some((item) => normalizeWixPostUrl(item.link) === postNormalized) ||
      (postNormalized !== null && palavraByUrl.has(postNormalized));
    // O aviso chega segundos depois da publicação. Se a matéria nasceu no
    // Portal, o mapa `wixPostId`/`wixPostUrl` pode ainda estar sendo
    // gravado: espera um pouco e relê antes de importar, para não duplicar.
    // Vale também para a matéria já listada, porque a API a lista na hora.
    const alreadyKnown =
      (postNormalized !== null && known.has(postNormalized)) ||
      Boolean(options.postId && known.has(`wix-post-id:${options.postId}`));
    if (!alreadyKnown) {
      const wait =
        options.waitBeforeWebhookImport ??
        (() => new Promise<void>((resolve) => setTimeout(resolve, WEBHOOK_SETTLE_MS)));
      await wait();
      const fresh = await loadKnownSourceUrls(container, authContext.tenantId);
      for (const entry of fresh) known.add(entry);
    }
    if (!inFeed) {
      const categoriaAvisada =
        postNormalized && looksLikePalavraDoVeneravel(postNormalized)
          ? PALAVRA_DO_VENERAVEL_CATEGORIA
          : 'Notícias VL6';
      if (options.postId && known.has(`wix-post-id:${options.postId}`)) {
        report.alreadyInPortal += 1;
      } else {
        await importAndPublish(
          options.postUrl,
          options.postUrl,
          categoriaAvisada,
          options.postId ?? undefined,
        );
      }
    }
  }

  // Mais antigas primeiro, para a ordem de criação acompanhar a do site.
  // Cada editoria entra na sua categoria: notícia em Notícias, Palavra na
  // categoria própria, sem mistura em nenhuma tela do Portal.
  const ordered = [
    ...newsItems.map((item) => ({
      item,
      categoria: 'Notícias VL6',
      wixPostId: item.wixPostId,
    })),
    ...palavraEntries.map(({ item, wixPostId }) => ({
      item,
      categoria: PALAVRA_DO_VENERAVEL_CATEGORIA,
      wixPostId,
    })),
  ].sort((a, b) => (a.item.publishedAt?.getTime() ?? 0) - (b.item.publishedAt?.getTime() ?? 0));
  for (const { item, categoria, wixPostId } of ordered) {
    await importAndPublish(item.link, item.title, categoria, wixPostId);
  }

  return report;
}
