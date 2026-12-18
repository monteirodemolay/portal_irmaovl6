/**
 * Acesso ao Wix para o site público: Blog (Notícias e Palavra do Venerável)
 * e a coleção CMS `SitePublico` (textos institucionais editados no painel).
 *
 * Puro e testável: recebe `fetch` e a configuração. A chave de API só
 * existe no servidor (env `WIX_API_KEY` da Vercel) e nunca vai ao navegador.
 */
import type { WixPublicConfig } from '@/lib/content/wix-public-sync';
import {
  firstRicosImage,
  instagramEmbedDe,
  ricosToHtml,
  stripLeadDuplicates,
  type RicosNode,
} from './ricos-to-html';
import { SITE_COLLECTION_ID, type SecaoChave } from './site-content';

export type FetchFn = typeof fetch;
export type EditoriaPublica = 'Notícias' | 'Palavra do Venerável';

const WIX_API_BASE = 'https://www.wixapis.com';
const REQUEST_TIMEOUT_MS = 8000;

export interface MateriaResumo {
  id: string;
  slug: string;
  titulo: string;
  resumo: string;
  capaUrl: string | null;
  capaAlt: string;
  dataPublicacao: string | null;
  editoria: EditoriaPublica;
  minutosLeitura: number;
}

export interface Materia extends MateriaResumo {
  html: string;
  /** Reels/post do Instagram citado na matéria, pronto para incorporar. */
  instagramEmbed: string | null;
}

export interface PaginaMaterias {
  itens: MateriaResumo[];
  total: number;
}

export async function wixFetch(
  config: Pick<WixPublicConfig, 'apiKey' | 'siteId'>,
  fetchFn: FetchFn,
  method: 'GET' | 'POST' | 'PUT',
  path: string,
  body?: unknown,
): Promise<Record<string, unknown>> {
  const response = await fetchFn(`${WIX_API_BASE}${path}`, {
    method,
    headers: {
      // A chave de API do Wix vai crua no Authorization, sem "Bearer".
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
    const message = typeof parsed.message === 'string' ? `: ${parsed.message.slice(0, 200)}` : '';
    const error = new Error(`O Wix respondeu ${response.status}${message}`);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }
  return parsed;
}

interface WixPost {
  id?: string;
  slug?: string;
  title?: string;
  excerpt?: string;
  firstPublishedDate?: string;
  categoryIds?: string[];
  minutesToRead?: number;
  heroImage?: { url?: string; altText?: string };
  media?: { wixMedia?: { image?: { url?: string } }; altText?: string; displayed?: boolean };
  richContent?: { nodes?: RicosNode[] };
}

function editoriaDe(post: WixPost, categoryIds: WixPublicConfig['categoryIds']): EditoriaPublica {
  const ids = post.categoryIds ?? [];
  const palavraId = categoryIds['Palavra do Venerável'];
  if (palavraId && ids.includes(palavraId)) return 'Palavra do Venerável';
  // Palavra antiga publicada sem categoria (09/11/2026): reconhecida pelo slug.
  if ((post.slug ?? '').toLowerCase().startsWith('palavra-do-veneravel')) return 'Palavra do Venerável';
  return 'Notícias';
}

function capaDe(post: WixPost): { url: string | null; alt: string } {
  const url =
    post.media?.wixMedia?.image?.url ?? post.heroImage?.url ?? firstRicosImage(post.richContent) ?? null;
  return {
    url: url && url.startsWith('https://') ? url : null,
    alt: post.media?.altText ?? post.heroImage?.altText ?? '',
  };
}

export function toMateriaResumo(
  post: WixPost,
  categoryIds: WixPublicConfig['categoryIds'],
): MateriaResumo | null {
  if (!post.id || !post.slug || !post.title) return null;
  const capa = capaDe(post);
  return {
    id: post.id,
    slug: post.slug,
    titulo: post.title,
    resumo: post.excerpt?.trim() ?? '',
    capaUrl: capa.url,
    capaAlt: capa.alt || post.title,
    dataPublicacao: post.firstPublishedDate ?? null,
    editoria: editoriaDe(post, categoryIds),
    minutosLeitura: Math.max(1, post.minutesToRead ?? 1),
  };
}

/** Lista as matérias publicadas de uma editoria, mais novas primeiro. */
export async function listarMaterias(
  config: WixPublicConfig,
  fetchFn: FetchFn,
  editoria: EditoriaPublica,
  { limit, offset }: { limit: number; offset: number },
): Promise<PaginaMaterias> {
  const categoryId = config.categoryIds[editoria];
  const filter = categoryId ? { categoryIds: { $hasSome: [categoryId] } } : {};
  const result = await wixFetch(config, fetchFn, 'POST', '/blog/v3/posts/query', {
    query: {
      filter,
      sort: [{ fieldName: 'firstPublishedDate', order: 'DESC' }],
      paging: { limit, offset },
    },
  });
  const posts = (result.posts as WixPost[] | undefined) ?? [];
  const meta = (result.pagingMetadata ?? result.metaData) as { total?: number } | undefined;
  return {
    itens: posts
      .map((post) => toMateriaResumo(post, config.categoryIds))
      .filter((item): item is MateriaResumo => item !== null),
    total: meta?.total ?? posts.length,
  };
}

/** Uma matéria pelo slug, com o texto em HTML. `null` quando não existe. */
export async function lerMateria(
  config: WixPublicConfig,
  fetchFn: FetchFn,
  slug: string,
): Promise<Materia | null> {
  let result: Record<string, unknown>;
  try {
    result = await wixFetch(
      config,
      fetchFn,
      'GET',
      `/blog/v3/posts/slugs/${encodeURIComponent(slug)}?fieldsets=RICH_CONTENT`,
    );
  } catch (error) {
    if ((error as { status?: number }).status === 404) return null;
    throw error;
  }
  const post = result.post as WixPost | undefined;
  if (!post) return null;
  const resumo = toMateriaResumo(post, config.categoryIds);
  if (!resumo) return null;
  return {
    ...resumo,
    html: stripLeadDuplicates(ricosToHtml(post.richContent), resumo.capaUrl, resumo.resumo),
    instagramEmbed: instagramEmbedDe(post.richContent),
  };
}

interface WixDataItem {
  id?: string;
  data?: { _id?: string; chave?: string; conteudo?: unknown };
}

/** Todas as seções gravadas na coleção SitePublico, por chave. */
export async function lerSecoes(
  config: WixPublicConfig,
  fetchFn: FetchFn,
): Promise<Partial<Record<string, { id: string; conteudo: unknown }>>> {
  const result = await wixFetch(config, fetchFn, 'POST', '/wix-data/v2/items/query', {
    dataCollectionId: SITE_COLLECTION_ID,
    query: { paging: { limit: 50 } },
  });
  const out: Partial<Record<string, { id: string; conteudo: unknown }>> = {};
  for (const item of (result.dataItems as WixDataItem[] | undefined) ?? []) {
    const chave = item.data?.chave;
    const id = item.id ?? item.data?._id;
    if (chave && id) out[chave] = { id, conteudo: item.data?.conteudo };
  }
  return out;
}

/** Grava (cria ou substitui) uma seção na coleção SitePublico. */
export async function gravarSecao(
  config: WixPublicConfig,
  fetchFn: FetchFn,
  chave: SecaoChave,
  titulo: string,
  conteudo: unknown,
  atualizadoPor: string,
): Promise<void> {
  const existentes = await lerSecoes(config, fetchFn);
  const data = { chave, titulo, conteudo, atualizadoPor };
  const atual = existentes[chave];
  if (atual) {
    await wixFetch(config, fetchFn, 'PUT', `/wix-data/v2/items/${encodeURIComponent(atual.id)}`, {
      dataCollectionId: SITE_COLLECTION_ID,
      dataItem: { id: atual.id, data },
    });
  } else {
    await wixFetch(config, fetchFn, 'POST', '/wix-data/v2/items', {
      dataCollectionId: SITE_COLLECTION_ID,
      dataItem: { data },
    });
  }
}
