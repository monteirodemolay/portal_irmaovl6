import 'server-only';

import { createHash } from 'node:crypto';
import type { News } from '@vl6/domain';
import type { createServerContainer } from '@vl6/infra';
import { WixMediaStorageAdapter, wixFileIdFromStaticUrl } from '@vl6/infra';
import {
  evaluatePublicGate,
  extractPublicImageUrls,
  htmlToRicos,
  serializePublicNews,
  type PublicNewsPayload,
  type RicosImageRef,
  type WixPublicCategory,
} from './wix-public-publish';

/**
 * Sincronizador servidor Portal do Irmão → Wix público (vl6.com.br), pelas
 * APIs oficiais do Wix (Blog Draft Posts, Categories e Media import), com
 * chave de API do site guardada só em variável de ambiente da Vercel.
 *
 * Garantias:
 * - Publicar no Portal nunca falha porque o Wix caiu: toda falha vira estado
 *   gravado na notícia (`wixSyncStatus`/`wixSyncError`) em linguagem humana.
 * - Sem configuração, nada é enviado e a notícia fica "aguardando
 *   configuração" até as variáveis existirem; republicar/editar tenta de novo.
 * - Idempotente: `wixPostId` guarda o mapa Portal ↔ Wix; editar atualiza o
 *   mesmo post (UPDATE_PUBLISH) e desmarcar/despublicar volta o post a
 *   rascunho no Wix (UPDATE_REVERT_TO_DRAFT). Hash evita reenvio sem mudança.
 */

type ServerContainer = ReturnType<typeof createServerContainer>;
type FetchFn = typeof fetch;

const WIX_API_BASE = 'https://www.wixapis.com';
const REQUEST_TIMEOUT_MS = 60_000;

export interface WixPublicConfig {
  apiKey: string;
  siteId: string;
  authorMemberId: string;
  categoryIds: Partial<Record<WixPublicCategory, string>>;
  mediaFolderId: string | null;
}

/**
 * Identificadores públicos já conferidos do site vl6.com.br (não são
 * segredo). Variável de ambiente, quando definida, tem prioridade. O único
 * segredo é a chave de API, que só existe em env da Vercel.
 */
const WIX_DEFAULT_SITE_ID = '5ffa01ac-42b4-48e6-aacc-31adb6fe3dac';
const WIX_DEFAULT_AUTHOR_MEMBER_ID = '8ddb0c88-3638-44d6-accf-0e611e3e1cf2';
const WIX_DEFAULT_CATEGORY_IDS: Record<WixPublicCategory, string> = {
  Notícias: '7a4c0ff9-ec4a-488f-a1e8-65c97642beb2',
  'Palavra do Venerável': '0b60cdeb-6603-4910-9275-a88c70a2b209',
};

export function readWixPublicConfig(
  env: Record<string, string | undefined> = process.env,
): { config: WixPublicConfig } | { missing: string[] } {
  if (!env.WIX_API_KEY?.trim()) return { missing: ['WIX_API_KEY'] };
  return {
    config: {
      apiKey: env.WIX_API_KEY.trim(),
      siteId: env.WIX_SITE_ID?.trim() || WIX_DEFAULT_SITE_ID,
      authorMemberId: env.WIX_BLOG_AUTHOR_MEMBER_ID?.trim() || WIX_DEFAULT_AUTHOR_MEMBER_ID,
      categoryIds: {
        Notícias: env.WIX_CATEGORY_NOTICIAS_ID?.trim() || WIX_DEFAULT_CATEGORY_IDS.Notícias,
        'Palavra do Venerável':
          env.WIX_CATEGORY_PALAVRA_VENERAVEL_ID?.trim() ||
          WIX_DEFAULT_CATEGORY_IDS['Palavra do Venerável'],
      },
      mediaFolderId: env.WIX_MEDIA_FOLDER_ID?.trim() || null,
    },
  };
}

export interface WixPublicSyncResult {
  status: NonNullable<News['wixSyncStatus']> | 'sem_alteracao' | 'nao_aplicavel';
  wixPostId: string | null;
  wixPostUrl: string | null;
  error: string | null;
}

interface SyncOptions {
  fetchFn?: FetchFn;
  env?: Record<string, string | undefined>;
  now?: () => Date;
}

export async function wixRequest(
  config: WixPublicConfig,
  fetchFn: FetchFn,
  method: string,
  path: string,
  body?: unknown,
): Promise<Record<string, unknown>> {
  const response = await fetchFn(`${WIX_API_BASE}${path}`, {
    method,
    headers: {
      // Chave de API do Wix vai crua no Authorization, sem "Bearer".
      Authorization: config.apiKey,
      'wix-site-id': config.siteId,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: 'no-store',
  });
  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    parsed = {};
  }
  if (!response.ok) {
    const detail =
      typeof parsed.message === 'string'
        ? parsed.message
        : typeof (parsed.details as { applicationError?: { description?: string } } | undefined)
              ?.applicationError?.description === 'string'
          ? (parsed.details as { applicationError: { description: string } }).applicationError
              .description
          : '';
    throw new Error(
      `O Wix respondeu ${response.status}${detail ? `: ${detail.slice(0, 240)}` : ''}.`,
    );
  }
  return parsed;
}

function mimeTypeFor(url: string): string | undefined {
  const extension = new URL(url).pathname.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
  };
  return extension ? map[extension] : undefined;
}

function displayNameFor(slug: string, index: number, url: string): string {
  const extension = new URL(url).pathname.split('.').pop()?.toLowerCase();
  const safeExtension = extension && /^[a-z0-9]{2,5}$/.test(extension) ? extension : 'jpg';
  return `${slug || 'noticia'}-${index + 1}.${safeExtension}`;
}

/**
 * Importa uma imagem para a mídia do Wix. Falha de imagem não derruba a
 * matéria: ela sai sem aquela imagem e o aviso fica registrado.
 */
async function importImage(
  config: WixPublicConfig,
  fetchFn: FetchFn,
  url: string,
  displayName: string,
  parentFolderId: string | null,
): Promise<RicosImageRef> {
  // Foto que já está no Wix Media: usa a mesma, sem importar cópia.
  const existingId = wixFileIdFromStaticUrl(url);
  if (existingId) return { id: existingId };
  const folderId = parentFolderId ?? config.mediaFolderId;
  const result = await wixRequest(config, fetchFn, 'POST', '/site-media/v1/files/import', {
    url,
    mediaType: 'IMAGE',
    displayName,
    ...(mimeTypeFor(url) ? { mimeType: mimeTypeFor(url) } : {}),
    ...(folderId ? { parentFolderId: folderId } : {}),
  });
  const file = result.file as
    { id?: string; media?: { image?: { width?: number; height?: number } } } | undefined;
  if (!file?.id) throw new Error('O Wix não devolveu o identificador da imagem importada.');
  return {
    id: file.id,
    width: file.media?.image?.width,
    height: file.media?.image?.height,
  };
}

async function resolveCategoryId(
  config: WixPublicConfig,
  fetchFn: FetchFn,
  categoria: WixPublicCategory,
): Promise<string> {
  const configured = config.categoryIds[categoria];
  if (configured) return configured;
  const result = await wixRequest(config, fetchFn, 'GET', '/blog/v3/categories?paging.limit=100');
  const categories = Array.isArray(result.categories)
    ? (result.categories as Array<{ id?: string; label?: string }>)
    : [];
  const target = categoria.normalize('NFC').toLocaleLowerCase('pt-BR');
  const found = categories.find(
    (category) => category.label?.normalize('NFC').trim().toLocaleLowerCase('pt-BR') === target,
  );
  if (!found?.id) {
    throw new Error(
      `Categoria "${categoria}" não encontrada no blog do Wix. Crie a categoria no Wix ou configure o identificador dela na Vercel.`,
    );
  }
  return found.id;
}

export interface WixCategoryPost {
  id: string;
  title: string;
  slug: string;
  firstPublishedDate: string | null;
}

/**
 * Lista TODOS os posts publicados de uma categoria do blog do Wix, com
 * paginação completa (a API devolve até 100 por página). É o caminho para
 * importar o acervo inteiro de uma editoria: o RSS público só traz os
 * posts mais recentes do blog todo e deixava as Palavras antigas de fora.
 * Sem chave configurada devolve `null` e quem chama cai para o RSS.
 */
export async function listWixCategoryPosts(
  categoria: WixPublicCategory,
  options: SyncOptions = {},
): Promise<WixCategoryPost[] | null> {
  const read = readWixPublicConfig(options.env);
  if (!('config' in read)) return null;
  const config = read.config;
  const fetchFn = options.fetchFn ?? fetch;
  const categoryId = await resolveCategoryId(config, fetchFn, categoria);

  const posts: WixCategoryPost[] = [];
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const result = await wixRequest(config, fetchFn, 'POST', '/blog/v3/posts/query', {
      query: {
        filter: { categoryIds: { $hasSome: [categoryId] } },
        sort: [{ fieldName: 'firstPublishedDate', order: 'ASC' }],
        paging: { limit, offset },
      },
    });
    const page = Array.isArray(result.posts)
      ? (result.posts as Array<{
          id?: string;
          title?: string;
          slug?: string;
          firstPublishedDate?: string;
        }>)
      : [];
    for (const post of page) {
      if (!post.id || !post.title || !post.slug) continue;
      posts.push({
        id: post.id,
        title: post.title,
        slug: post.slug,
        firstPublishedDate: post.firstPublishedDate ?? null,
      });
    }
    const paging = result.pagingMetadata as { total?: number; hasNext?: boolean } | undefined;
    if (page.length < limit || paging?.hasNext === false) break;
    if (typeof paging?.total === 'number' && posts.length >= paging.total) break;
  }
  return posts;
}

function postUrlFromResponse(
  response: Record<string, unknown>,
  slug: string,
): { id: string | null; url: string } {
  const draft = (response.draftPost ?? response.post ?? {}) as {
    id?: string;
    url?: { base?: string; path?: string };
    slug?: string;
  };
  const base = draft.url?.base?.replace(/\/+$/, '');
  const path = draft.url?.path ? `/${draft.url.path.replace(/^\/+/, '')}` : null;
  return {
    id: draft.id ?? null,
    url: base && path ? `${base}${path}` : `https://www.vl6.com.br/post/${draft.slug ?? slug}`,
  };
}

function contentHash(payload: PublicNewsPayload): string {
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

async function recordState(
  container: ServerContainer,
  newsId: string,
  patch: Partial<
    Pick<
      News,
      | 'wixPostId'
      | 'wixPostUrl'
      | 'wixSyncStatus'
      | 'wixSyncError'
      | 'wixContentHash'
      | 'wixSyncedAt'
    >
  >,
): Promise<void> {
  const fresh = await container.repositories.news.findById(newsId);
  if (!fresh) return;
  await container.repositories.news.update({ ...fresh, ...patch });
}

function humanError(error: unknown): string {
  const message = error instanceof Error ? error.message : 'Falha inesperada ao falar com o Wix.';
  return `${message} A notícia continua publicada no Portal; corrija e salve/publicar de novo para tentar outra vez.`.slice(
    0,
    500,
  );
}

/**
 * Tira do ar no Wix o post ligado a esta notícia (despublicar ou
 * excluir no Portal). Mantém `wixPostId`/`wixPostUrl` como mapa anti-laço e
 * para republicar no mesmo post se a notícia voltar a ser publicada.
 */
export async function revertNewsFromPublicPortal(
  container: ServerContainer,
  news: News,
  options: SyncOptions = {},
): Promise<WixPublicSyncResult> {
  if (!news.wixPostId) {
    return {
      status: 'nao_aplicavel',
      wixPostId: null,
      wixPostUrl: news.wixPostUrl ?? null,
      error: null,
    };
  }
  const read = readWixPublicConfig(options.env);
  if ('missing' in read) {
    const error = `Retirada do vl6.com.br aguardando configuração (${read.missing.join(', ')}). O post pode continuar no ar até a configuração ser concluída.`;
    await recordState(container, news.id, {
      wixSyncStatus: 'aguardando_configuracao',
      wixSyncError: error,
    }).catch(() => undefined);
    return {
      status: 'aguardando_configuracao',
      wixPostId: news.wixPostId,
      wixPostUrl: news.wixPostUrl ?? null,
      error,
    };
  }
  try {
    await wixRequest(
      read.config,
      options.fetchFn ?? fetch,
      'PATCH',
      `/blog/v3/draft-posts/${encodeURIComponent(news.wixPostId)}`,
      {
        draftPost: { memberId: read.config.authorMemberId },
        action: 'UPDATE_REVERT_TO_DRAFT',
      },
    );
    await recordState(container, news.id, {
      wixSyncStatus: 'despublicado',
      wixSyncError: null,
      wixContentHash: null,
      wixSyncedAt: (options.now ?? (() => new Date()))(),
    });
    return {
      status: 'despublicado',
      wixPostId: news.wixPostId,
      wixPostUrl: news.wixPostUrl ?? null,
      error: null,
    };
  } catch (error) {
    const message = humanError(error);
    await recordState(container, news.id, { wixSyncStatus: 'erro', wixSyncError: message }).catch(
      () => undefined,
    );
    return {
      status: 'erro',
      wixPostId: news.wixPostId,
      wixPostUrl: news.wixPostUrl ?? null,
      error: message,
    };
  }
}

/**
 * Ponto único chamado depois de salvar/publicar/despublicar uma notícia.
 * Nunca lança: o resultado editorial no Portal já está gravado antes daqui.
 */
export async function syncNewsToPublicPortal(
  container: ServerContainer,
  newsId: string,
  options: SyncOptions = {},
): Promise<WixPublicSyncResult> {
  const fetchFn = options.fetchFn ?? fetch;
  const now = options.now ?? (() => new Date());
  let news: News | null = null;
  try {
    news = await container.repositories.news.findById(newsId);
    if (!news) {
      return { status: 'nao_aplicavel', wixPostId: null, wixPostUrl: null, error: null };
    }

    const gate = evaluatePublicGate(news);
    if (!gate.ok) {
      // Já esteve no ar e deixou de poder sair: retira do Wix.
      if (news.wixPostId && news.wixSyncStatus !== 'despublicado') {
        return await revertNewsFromPublicPortal(container, news, options);
      }
      // Publicada, mas barrada pelo portão (categoria/texto): avisa na ficha.
      // Fora do Site por escolha da Gestão não é erro.
      if (news.publicado && !news.deletedAt && !news.foraDoSite) {
        await recordState(container, news.id, { wixSyncStatus: 'erro', wixSyncError: gate.reason });
        return {
          status: 'erro',
          wixPostId: news.wixPostId ?? null,
          wixPostUrl: news.wixPostUrl ?? null,
          error: gate.reason,
        };
      }
      return {
        status: 'nao_aplicavel',
        wixPostId: news.wixPostId ?? null,
        wixPostUrl: news.wixPostUrl ?? null,
        error: null,
      };
    }

    const payload = serializePublicNews(news);
    if (!payload) {
      return {
        status: 'nao_aplicavel',
        wixPostId: news.wixPostId ?? null,
        wixPostUrl: news.wixPostUrl ?? null,
        error: null,
      };
    }
    const hash = contentHash(payload);
    if (news.wixPostId && news.wixSyncStatus === 'publicado' && news.wixContentHash === hash) {
      return {
        status: 'sem_alteracao',
        wixPostId: news.wixPostId,
        wixPostUrl: news.wixPostUrl ?? null,
        error: null,
      };
    }

    const read = readWixPublicConfig(options.env);
    if ('missing' in read) {
      const error = `Aguardando configuração do Portal público na Vercel (${read.missing.join(', ')}). A notícia está publicada no Portal e sai no vl6.com.br assim que a configuração for concluída e ela for salva/publicada de novo.`;
      await recordState(container, news.id, {
        wixSyncStatus: 'aguardando_configuracao',
        wixSyncError: error,
      });
      return {
        status: 'aguardando_configuracao',
        wixPostId: news.wixPostId ?? null,
        wixPostUrl: news.wixPostUrl ?? null,
        error,
      };
    }
    const config = read.config;

    const warnings: string[] = [];
    const imageUrls = [
      ...(payload.imagemCapaUrl ? [payload.imagemCapaUrl] : []),
      ...extractPublicImageUrls(payload.conteudoHtml),
    ].filter((url, index, all) => all.indexOf(url) === index);
    const imported = new Map<string, RicosImageRef>();
    // Imagens novas vão para a pasta da publicação no Wix Media
    // (ano > mês > data e título), regra de docs/architecture/27.
    let publicationFolderId: string | null = null;
    if (!config.mediaFolderId && imageUrls.some((url) => !wixFileIdFromStaticUrl(url))) {
      try {
        publicationFolderId = await new WixMediaStorageAdapter(
          { apiKey: config.apiKey, siteId: config.siteId },
          fetchFn,
        ).folderIdFor({
          tipo: 'evento',
          data: payload.dataPublicacao ? new Date(payload.dataPublicacao) : new Date(),
          titulo: payload.titulo,
        });
      } catch {
        publicationFolderId = null;
      }
    }
    for (const [index, url] of imageUrls.entries()) {
      try {
        imported.set(
          url,
          await importImage(
            config,
            fetchFn,
            url,
            displayNameFor(payload.slug, index, url),
            publicationFolderId,
          ),
        );
      } catch {
        warnings.push(
          'Uma imagem não pôde ser importada para o Wix e ficou de fora da matéria pública.',
        );
      }
    }
    const cover = payload.imagemCapaUrl ? imported.get(payload.imagemCapaUrl) : undefined;
    const categoryId = await resolveCategoryId(config, fetchFn, payload.categoria);

    const draftPost: Record<string, unknown> = {
      title: payload.titulo,
      memberId: config.authorMemberId,
      categoryIds: [categoryId],
      richContent: htmlToRicos(payload.conteudoHtml, imported),
      ...(payload.subtitulo ? { excerpt: payload.subtitulo } : {}),
      ...(payload.slug ? { seoSlug: payload.slug } : {}),
      ...(payload.dataPublicacao ? { firstPublishedDate: payload.dataPublicacao } : {}),
      ...(cover
        ? {
            media: {
              wixMedia: { image: { id: cover.id } },
              displayed: true,
              custom: true,
            },
          }
        : {}),
    };

    const response = news.wixPostId
      ? await wixRequest(
          config,
          fetchFn,
          'PATCH',
          `/blog/v3/draft-posts/${encodeURIComponent(news.wixPostId)}`,
          { draftPost, action: 'UPDATE_PUBLISH' },
        )
      : await wixRequest(config, fetchFn, 'POST', '/blog/v3/draft-posts', {
          draftPost,
          publish: true,
        });

    const { id, url } = postUrlFromResponse(response, payload.slug);
    const wixPostId = id ?? news.wixPostId ?? null;
    const warning = warnings.length > 0 ? [...new Set(warnings)].join(' ') : null;
    await recordState(container, news.id, {
      wixPostId,
      wixPostUrl: url,
      wixSyncStatus: 'publicado',
      wixSyncError: warning,
      wixContentHash: hash,
      wixSyncedAt: now(),
    });
    return { status: 'publicado', wixPostId, wixPostUrl: url, error: warning };
  } catch (error) {
    const message = humanError(error);
    if (news) {
      await recordState(container, news.id, { wixSyncStatus: 'erro', wixSyncError: message }).catch(
        () => undefined,
      );
    }
    return {
      status: 'erro',
      wixPostId: news?.wixPostId ?? null,
      wixPostUrl: news?.wixPostUrl ?? null,
      error: message,
    };
  }
}
