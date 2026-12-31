import 'server-only';

import { readWixPublicConfig, wixRequest } from './wix-public-sync';

/**
 * Leitura de uma matéria do blog do Wix pela API oficial (Blog Posts).
 *
 * Desde que www.vl6.com.br passou a ser servido pelo próprio Portal, os
 * endereços do site antigo (`/blog-feed.xml` e a página `/post/<slug>`) não
 * existem mais. O texto, a capa e as fotos da matéria vêm agora da API, com a
 * mesma chave já usada na publicação Portal → Wix.
 */

interface RicosDecoration {
  type?: string;
  fontWeightValue?: number;
  italicData?: boolean;
  underlineData?: boolean;
  linkData?: { link?: { url?: string } };
}

export interface RicosNode {
  type?: string;
  nodes?: RicosNode[];
  textData?: { text?: string; decorations?: RicosDecoration[] };
  headingData?: { level?: number };
  imageData?: { image?: { src?: { id?: string; url?: string } } };
  galleryData?: {
    items?: Array<{ image?: { media?: { src?: { id?: string; url?: string } } } }>;
  };
}

export interface WixBlogPostContent {
  id: string;
  title: string;
  excerpt: string | null;
  publishedAt: string | null;
  coverUrl: string | null;
  contentHtml: string;
  imageUrls: string[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function textNodeToHtml(node: RicosNode): string {
  const text = node.textData?.text ?? '';
  let html = escapeHtml(text).replace(/\n/g, '<br />');
  if (!text.trim()) return html;
  for (const decoration of node.textData?.decorations ?? []) {
    if (decoration.type === 'BOLD' && (decoration.fontWeightValue ?? 700) >= 600) {
      html = `<strong>${html}</strong>`;
    } else if (decoration.type === 'ITALIC' && decoration.italicData !== false) {
      html = `<em>${html}</em>`;
    } else if (decoration.type === 'UNDERLINE' && decoration.underlineData !== false) {
      html = `<u>${html}</u>`;
    } else if (decoration.type === 'LINK') {
      const url = decoration.linkData?.link?.url ?? '';
      if (/^https?:\/\//i.test(url)) {
        html = `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${html}</a>`;
      }
    }
  }
  return html;
}

function inlineHtml(node: RicosNode): string {
  return (node.nodes ?? [])
    .map((child) => (child.type === 'TEXT' ? textNodeToHtml(child) : inlineHtml(child)))
    .join('');
}

/** Texto da matéria em HTML simples; imagens e galerias saem à parte. */
export function ricosToHtml(nodes: RicosNode[]): string {
  const blocks: string[] = [];
  for (const node of nodes) {
    if (node.type === 'BULLETED_LIST' || node.type === 'ORDERED_LIST') {
      const tag = node.type === 'ORDERED_LIST' ? 'ol' : 'ul';
      const items = (node.nodes ?? []).map((item) => `<li>${inlineHtml(item)}</li>`).join('');
      if (items) blocks.push(`<${tag}>${items}</${tag}>`);
      continue;
    }
    if (node.type === 'PARAGRAPH' || node.type === 'HEADING' || node.type === 'BLOCKQUOTE') {
      const html = inlineHtml(node);
      // O Wix usa parágrafo vazio como espaço; no Portal o espaço é do estilo.
      if (!html.trim()) continue;
      if (node.type === 'HEADING') {
        const level = Math.min(4, Math.max(2, node.headingData?.level ?? 2));
        blocks.push(`<h${level}>${html}</h${level}>`);
      } else {
        blocks.push(
          node.type === 'BLOCKQUOTE' ? `<blockquote>${html}</blockquote>` : `<p>${html}</p>`,
        );
      }
      continue;
    }
    if (node.nodes?.length) {
      const nested = ricosToHtml(node.nodes);
      if (nested) blocks.push(nested);
    }
  }
  return blocks.join('\n');
}

function wixImageUrl(src: { id?: string; url?: string } | undefined): string | null {
  const value = src?.url ?? src?.id;
  if (!value) return null;
  return /^https?:\/\//i.test(value) ? value : `https://static.wixstatic.com/media/${value}`;
}

export function ricosImageUrls(nodes: RicosNode[]): string[] {
  const urls = new Set<string>();
  for (const node of nodes) {
    const image = wixImageUrl(node.imageData?.image?.src);
    if (image) urls.add(image);
    for (const item of node.galleryData?.items ?? []) {
      const url = wixImageUrl(item.image?.media?.src);
      if (url) urls.add(url);
    }
    for (const url of ricosImageUrls(node.nodes ?? [])) urls.add(url);
  }
  return [...urls];
}

/** Slug de um link `https://www.vl6.com.br/post/<slug>`, ou `null`. */
export function wixPostSlugFromUrl(value: string): string | null {
  try {
    const path = decodeURIComponent(new URL(value).pathname);
    return path.match(/^\/post\/([^/]+)\/?$/)?.[1] ?? null;
  } catch {
    return null;
  }
}

/**
 * Lê a matéria publicada pelo slug. Devolve `null` quando a chave do Wix não
 * está configurada, para quem chama seguir pela página pública.
 */
export async function fetchWixPostBySlug(
  slug: string,
  options: { fetchFn?: typeof fetch; env?: Record<string, string | undefined> } = {},
): Promise<WixBlogPostContent | null> {
  const read = readWixPublicConfig(options.env);
  if (!('config' in read)) return null;
  const result = await wixRequest(
    read.config,
    options.fetchFn ?? fetch,
    'GET',
    `/blog/v3/posts/slugs/${encodeURIComponent(slug)}?fieldsets=RICH_CONTENT`,
  );
  const post = result.post as
    | {
        id?: string;
        title?: string;
        excerpt?: string;
        firstPublishedDate?: string;
        richContent?: { nodes?: RicosNode[] };
        media?: { wixMedia?: { image?: { id?: string; url?: string } } };
      }
    | undefined;
  if (!post?.id || !post.title) throw new Error('O Wix não devolveu a matéria pedida.');
  const nodes = post.richContent?.nodes ?? [];
  return {
    id: post.id,
    title: post.title,
    excerpt: post.excerpt?.trim() || null,
    publishedAt: post.firstPublishedDate ?? null,
    coverUrl: wixImageUrl(post.media?.wixMedia?.image),
    contentHtml: ricosToHtml(nodes),
    imageUrls: ricosImageUrls(nodes),
  };
}
