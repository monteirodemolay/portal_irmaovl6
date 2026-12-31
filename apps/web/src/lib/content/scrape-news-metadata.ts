import 'server-only';
import { logger } from '@vl6/shared';
import * as Sentry from '@sentry/nextjs';
import { extractOgMetadata } from '@/modules/content/lib/extract-og-metadata';
import { fetchWixPostBySlug, wixPostSlugFromUrl } from './wix-blog-post';

const FETCH_TIMEOUT_MS = 15_000;
const ALLOWED_HOSTS = new Set(['vl6.com.br', 'www.vl6.com.br']);

function decodeHtmlEntities(value: string): string {
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    mdash: '—',
    ndash: '–',
    hellip: '…',
  };

  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-zA-Z]+);/g, (match, name: string) => named[name] ?? match);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeWhitespace(value: string): string {
  return value
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function textToHtml(value: string): string {
  return normalizeWhitespace(decodeHtmlEntities(value))
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br />')}</p>`)
    .join('\n');
}

function absoluteUrl(value: string, baseUrl: string): string | null {
  try {
    const url = new URL(decodeHtmlEntities(value), baseUrl);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function findArticleJsonLd(html: string): Record<string, unknown> | null {
  for (const match of html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    const raw = match[1]?.trim();
    if (!raw) continue;

    try {
      const parsed = JSON.parse(raw) as unknown;
      const stack: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed];

      while (stack.length > 0) {
        const item = stack.shift();
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;

        const record = item as Record<string, unknown>;
        const type = record['@type'];
        const types = Array.isArray(type) ? type : [type];
        if (
          types.some(
            (candidate) =>
              candidate === 'Article' || candidate === 'NewsArticle' || candidate === 'BlogPosting',
          )
        ) {
          return record;
        }

        const graph = record['@graph'];
        if (Array.isArray(graph)) stack.push(...graph);
      }
    } catch {
      // Alguns CMSs podem emitir blocos JSON-LD inválidos; tenta o próximo.
    }
  }

  return null;
}

function extractJsonLdImage(
  article: Record<string, unknown> | null,
  baseUrl: string,
): string | null {
  if (!article) return null;
  const value = article.image;
  const candidates = Array.isArray(value) ? value : [value];

  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      const url = absoluteUrl(candidate, baseUrl);
      if (url) return url;
    }
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      const urlValue = (candidate as Record<string, unknown>).url;
      if (typeof urlValue === 'string') {
        const url = absoluteUrl(urlValue, baseUrl);
        if (url) return url;
      }
    }
  }

  return null;
}

function extractArticleBodyHtml(
  html: string,
  article: Record<string, unknown> | null,
): string | null {
  if (article && typeof article.articleBody === 'string' && article.articleBody.trim()) {
    const body = article.articleBody.trim();
    return /<\/?[a-z][\s\S]*>/i.test(body) ? body : textToHtml(body);
  }

  const candidates = [/<article\b[^>]*>([\s\S]*?)<\/article>/i, /<main\b[^>]*>([\s\S]*?)<\/main>/i];

  for (const regex of candidates) {
    const match = html.match(regex);
    if (match?.[1] && match[1].replace(/<[^>]+>/g, '').trim().length > 120) {
      return match[1];
    }
  }

  return null;
}

function sanitizeImportedHtml(source: string, baseUrl: string): string {
  let html = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(
      /<(script|style|noscript|svg|canvas|iframe|form|button|input|select|textarea|nav|header|footer|aside)\b[\s\S]*?<\/\1>/gi,
      '',
    )
    .replace(
      /<(script|style|noscript|svg|canvas|iframe|form|button|input|select|textarea)\b[^>]*\/?\s*>/gi,
      '',
    );

  html = html.replace(
    /<img\b([^>]*?)\bsrc\s*=\s*(["'])(.*?)\2([^>]*)>/gi,
    (_full, before: string, _quote: string, src: string, after: string) => {
      const normalized = absoluteUrl(src, baseUrl);
      if (!normalized) return '';
      const altMatch = `${before} ${after}`.match(/\balt\s*=\s*(["'])(.*?)\1/i);
      const alt = altMatch?.[2] ? decodeHtmlEntities(altMatch[2]) : '';
      return `<img src="${escapeHtml(normalized)}" alt="${escapeHtml(alt)}" loading="lazy" />`;
    },
  );

  html = html.replace(
    /<a\b([^>]*?)\bhref\s*=\s*(["'])(.*?)\2([^>]*)>/gi,
    (_full, _before: string, _quote: string, href: string) => {
      const normalized = absoluteUrl(href, baseUrl);
      if (!normalized) return '<a>';
      return `<a href="${escapeHtml(normalized)}" target="_blank" rel="noopener noreferrer">`;
    },
  );

  html = html
    .replace(/\son[a-z]+\s*=\s*(["']).*?\1/gi, '')
    .replace(/\sstyle\s*=\s*(["']).*?\1/gi, '')
    .replace(/\sclass\s*=\s*(["']).*?\1/gi, '')
    .replace(/\sid\s*=\s*(["']).*?\1/gi, '')
    .replace(/\sdata-[a-z0-9_-]+\s*=\s*(["']).*?\1/gi, '');

  const allowedTags = new Set([
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'blockquote',
    'h2',
    'h3',
    'h4',
    'ul',
    'ol',
    'li',
    'figure',
    'figcaption',
    'img',
    'a',
    'span',
    'div',
  ]);

  html = html.replace(/<\/?([a-z0-9-]+)\b[^>]*>/gi, (tag, name: string) =>
    allowedTags.has(name.toLowerCase()) ? tag : '',
  );

  return normalizeWhitespace(html);
}

function extractMainHtml(html: string): string {
  return html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html;
}

function isLikelyNonEditorialImage(url: string, attributes: string): boolean {
  const alt = attributes.match(/\balt\s*=\s*(["'])(.*?)\1/i)?.[2] ?? '';
  const label = decodeHtmlEntities(url + ' ' + alt).toLocaleLowerCase('pt-BR');

  const blockedTerms = [
    'logo',
    'favicon',
    'icon',
    'avatar',
    'placeholder',
    'sprite',
    'brasao',
    'brasão',
    'portal do irmão',
    'portal do irmao',
    'portal vl6',
    'grande loja',
    'gleg',
    'selo',
    'assinatura',
  ];
  if (blockedTerms.some((term) => label.includes(term))) return true;

  const width = Number(attributes.match(/\bwidth\s*=\s*(["'])?(\d+)\1?/i)?.[2] ?? 0);
  const height = Number(attributes.match(/\bheight\s*=\s*(["'])?(\d+)\1?/i)?.[2] ?? 0);
  if (width > 0 && height > 0 && (width < 320 || height < 180)) return true;

  return /\.(svg|gif)(\?|$)/i.test(url);
}

const IMAGE_HOST_SUFFIXES = ['wixstatic.com', 'vl6.com.br'];

/** Fotos das matérias do Wix vêm de static.wixstatic.com; o resto é descartado. */
function isAllowedImageHost(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:') return false;
    if (!IMAGE_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))) {
      return false;
    }
    // Página de post não é foto (ex.: pedaço de srcset resolvido contra /post/...).
    return !(host.endsWith('vl6.com.br') && url.pathname.startsWith('/post/'));
  } catch {
    return false;
  }
}

function canonicalWixImageUrl(value: string): string {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (!host.endsWith('wixstatic.com')) return url.toString();

    // Wix costuma servir a mesma foto em muitas variantes:
    // /media/<asset>.jpg/v1/fill/w_320,h_240,... e /v1/fit/...
    // O prefixo anterior a /v1/ aponta para o arquivo original em resolução máxima.
    const v1Index = url.pathname.indexOf('/v1/');
    if (v1Index > 0) {
      url.pathname = url.pathname.slice(0, v1Index);
      url.search = '';
    }
    return url.toString();
  } catch {
    return value;
  }
}

function imageIdentity(value: string): string {
  const canonical = canonicalWixImageUrl(value);
  try {
    const url = new URL(canonical);
    return url.hostname.toLowerCase() + url.pathname;
  } catch {
    return canonical;
  }
}

/**
 * Lê os candidatos de um `srcset`. O Wix usa vírgulas dentro da própria URL
 * (`/v1/fill/w_147,h_98,al_c,q_80,enc_auto/foto.jpg 1x`), então separar só
 * por vírgula gerava pedaços como `enc_auto/foto.jpg`, que viravam links
 * quebrados relativos à página do post. A separação usa o descritor de
 * largura ou densidade (`147w`, `2x`) que fecha cada candidato; sem
 * descritores, separa por vírgula seguida de espaço.
 */
export function extractSrcsetCandidates(attributes: string): string[] {
  const raw = attributes.match(/\b(?:srcset|data-srcset)\s*=\s*(["'])(.*?)\1/i)?.[2] ?? '';
  if (!raw.trim()) return [];

  const descriptor = /\s+\d+(?:\.\d+)?[wx]\s*(?:,|$)\s*/i;
  const parts = descriptor.test(raw) ? raw.split(descriptor) : raw.split(/,\s+/);

  return parts
    .map((entry) => entry.trim().split(/\s+/)[0] ?? '')
    .filter((value): value is string => Boolean(value));
}

function extractAllImages(html: string, baseUrl: string): string[] {
  const urls = new Map<string, string>();

  for (const match of html.matchAll(/<img\b([^>]*)>/gi)) {
    const attributes = match[1] ?? '';
    const candidates = [
      attributes.match(/\b(?:src|data-src)\s*=\s*(["'])(.*?)\1/i)?.[2] ?? null,
      ...extractSrcsetCandidates(attributes),
    ].filter((value): value is string => Boolean(value));

    for (const source of candidates) {
      const normalized = absoluteUrl(source, baseUrl);
      if (!normalized || isLikelyNonEditorialImage(normalized, attributes)) continue;
      if (!isAllowedImageHost(normalized)) continue;
      if (!(/\.(jpe?g|png|webp)(\?|$)/i.test(normalized) || normalized.includes('wixstatic.com'))) {
        continue;
      }

      const fullResolution = canonicalWixImageUrl(normalized);
      const key = imageIdentity(fullResolution);
      if (!urls.has(key)) urls.set(key, fullResolution);
    }
  }

  return [...urls.values()].slice(0, 30);
}

function stripImagesFromContent(contentHtml: string): string {
  return normalizeWhitespace(
    contentHtml
      .replace(/<figure\b[^>]*>[\s\S]*?<img\b[\s\S]*?<\/figure>/gi, '')
      .replace(/<img\b[^>]*>/gi, ''),
  );
}

function appendImageGallery(contentHtml: string, images: string[]): string {
  if (images.length === 0) return contentHtml;

  const gallery = images
    .map((url) => '<figure><img src="' + escapeHtml(url) + '" alt="" loading="lazy" /></figure>')
    .join('\n');

  return contentHtml + '\n<div data-news-gallery="true">\n' + gallery + '\n</div>';
}

const IMAGE_CHECK_TIMEOUT_MS = 8_000;
const IMAGE_CHECK_CONCURRENCY = 6;
const MIN_IMAGE_BYTES = 2_048;

/**
 * Confere se o link responde de fato com uma foto: status 200, tipo
 * `image/jpeg|png|webp|avif` e tamanho mínimo quando informado. Evita que a
 * importação grave fotos em branco ou quebradas. Só consulta hosts de
 * imagem permitidos, o que mantém a proteção contra SSRF.
 */
async function isReachablePhoto(url: string): Promise<boolean> {
  if (!isAllowedImageHost(url)) return false;
  const request = async (method: 'HEAD' | 'GET') => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), IMAGE_CHECK_TIMEOUT_MS);
    try {
      return await fetch(url, {
        method,
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; PortalVL6/2.0; +https://portal.vl6.com.br)',
          Accept: 'image/avif,image/webp,image/jpeg,image/png,image/*;q=0.8',
          ...(method === 'GET' ? { Range: 'bytes=0-4095' } : {}),
        },
      });
    } finally {
      clearTimeout(timeout);
    }
  };

  try {
    let response = await request('HEAD');
    if (response.status === 405 || response.status === 403) response = await request('GET');
    if (!response.ok) return false;
    const type = (response.headers.get('content-type') ?? '').toLowerCase();
    if (!/^image\/(jpe?g|png|webp|avif)\b/.test(type)) return false;
    const length = Number(response.headers.get('content-length') ?? 0);
    if (response.status === 200 && length > 0 && length < MIN_IMAGE_BYTES) return false;
    return true;
  } catch {
    return false;
  }
}

/** Mantém, na ordem original, só os links que respondem como foto. */
export async function filterReachablePhotos(
  urls: string[],
  check: (url: string) => Promise<boolean> = isReachablePhoto,
): Promise<string[]> {
  const results = new Array<boolean>(urls.length).fill(false);
  let next = 0;
  async function worker() {
    while (next < urls.length) {
      const index = next++;
      results[index] = await check(urls[index]!);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(IMAGE_CHECK_CONCURRENCY, urls.length) }, () => worker()),
  );
  return urls.filter((_, index) => results[index]);
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PortalVL6/2.0; +https://portal.vl6.com.br)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}

export interface ScrapedNewsMedia {
  url: string;
  kind: 'image' | 'video' | 'document';
}

function extractLinkedMedia(html: string, baseUrl: string): ScrapedNewsMedia[] {
  const media = new Map<string, ScrapedNewsMedia>();

  for (const url of extractAllImages(html, baseUrl)) {
    media.set(url, { url, kind: 'image' });
  }

  for (const match of html.matchAll(/<(?:video|source)\b([^>]*)>/gi)) {
    const attributes = match[1] ?? '';
    const src = attributes.match(/\bsrc\s*=\s*(["'])(.*?)\1/i)?.[2];
    if (!src) continue;
    const normalized = absoluteUrl(src, baseUrl);
    if (!normalized) continue;
    const type = attributes.match(/\btype\s*=\s*(["'])(.*?)\1/i)?.[2]?.toLowerCase() ?? '';
    if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v)(?:\?|$)/i.test(normalized)) {
      media.set(normalized, { url: normalized, kind: 'video' });
    }
  }

  for (const match of html.matchAll(/<a\b[^>]*\bhref\s*=\s*(["'])(.*?)\1/gi)) {
    const normalized = absoluteUrl(match[2] ?? '', baseUrl);
    if (!normalized) continue;
    if (/\.(pdf|docx?|xlsx?|pptx?)(?:\?|$)/i.test(normalized)) {
      media.set(normalized, { url: normalized, kind: 'document' });
    } else if (/\.(mp4|webm|mov|m4v)(?:\?|$)/i.test(normalized)) {
      media.set(normalized, { url: normalized, kind: 'video' });
    }
  }

  return [...media.values()].slice(0, 60);
}

export type ScrapeNewsMetadataResult =
  | {
      ok: true;
      title: string;
      description: string | null;
      image: string | null;
      contentHtml: string;
      images: string[];
      media: ScrapedNewsMedia[];
      /** Data de publicação original, priorizando JSON-LD e depois Open Graph. */
      publishedAt: Date | null;
    }
  | { ok: false; error: string };

/**
 * Matéria do blog lida pela API do Wix, no mesmo formato da leitura da
 * página. `null` quando não é link de matéria ou não há chave configurada.
 */
async function readWixBlogPost(pageUrl: string): Promise<ScrapeNewsMetadataResult | null> {
  const slug = wixPostSlugFromUrl(pageUrl);
  if (!slug) return null;
  const post = await fetchWixPostBySlug(slug);
  if (!post) return null;

  const cover = post.coverUrl ? canonicalWixImageUrl(post.coverUrl) : null;
  const candidates = [...new Set(post.imageUrls.map(canonicalWixImageUrl))].slice(0, 60);
  const checked = new Set(
    await filterReachablePhotos([...new Set([...(cover ? [cover] : []), ...candidates])]),
  );
  const images = candidates.filter((url) => checked.has(url));
  const image = cover && checked.has(cover) ? cover : (images[0] ?? null);
  const contentHtml = appendImageGallery(
    post.contentHtml || (post.excerpt ? `<p>${escapeHtml(post.excerpt)}</p>` : ''),
    images.filter((url) => url !== image),
  );
  if (!contentHtml.trim()) {
    return { ok: false, error: 'A matéria foi encontrada no Wix, mas está sem texto.' };
  }
  const publishedAt = post.publishedAt ? new Date(post.publishedAt) : null;
  return {
    ok: true,
    title: post.title.trim(),
    description: post.excerpt,
    image,
    contentHtml,
    images,
    media: images.map((url) => ({ url, kind: 'image' as const })),
    publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
  };
}

/**
 * Importa conteúdo do site institucional da VL6.
 *
 * Matéria do blog (`/post/<slug>`) é lida pela API do Wix, porque a página
 * antiga deixou de existir quando o Site passou a ser servido pelo Portal.
 * A leitura da página continua para os demais links e para quando não há
 * chave do Wix configurada.
 *
 * A origem é deliberadamente restrita a vl6.com.br para evitar SSRF. Primeiro
 * tenta o JSON-LD de Article/NewsArticle/BlogPosting (que normalmente contém o
 * corpo completo do post no Wix); depois usa article/main renderizado como
 * fallback. As imagens são coletadas apenas na região editorial (article/main),
 * filtradas para remover logos/ícones e agrupadas em uma galeria própria.
 */
export async function scrapeNewsMetadata(pageUrl: string): Promise<ScrapeNewsMetadataResult> {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(pageUrl);
  } catch {
    return { ok: false, error: 'Link inválido.' };
  }

  if (parsedUrl.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsedUrl.hostname.toLowerCase())) {
    return { ok: false, error: 'Informe um link de notícia do site vl6.com.br.' };
  }

  try {
    const post = await readWixBlogPost(parsedUrl.toString());
    if (post) return post;
  } catch (error) {
    logger.warn('Falha ao ler a matéria pela API do Wix', {
      route: 'scrapeNewsMetadata',
      pageUrl,
      ...(error instanceof Error ? { message: error.message } : {}),
    });
  }

  let response: Response;
  try {
    response = await fetchWithTimeout(parsedUrl.toString());
  } catch (error) {
    logger.warn('Falha ao buscar página para importação de notícia', {
      route: 'scrapeNewsMetadata',
      pageUrl,
      ...(error instanceof Error ? { message: error.message } : {}),
    });
    Sentry.captureMessage('scrapeNewsMetadata: fetch falhou', {
      tags: { route: 'scrapeNewsMetadata' },
      extra: { pageUrl },
    });
    return { ok: false, error: 'Não foi possível acessar esse link. Verifique e tente novamente.' };
  }

  if (!response.ok) {
    return { ok: false, error: `A página respondeu com erro (HTTP ${response.status}).` };
  }

  const html = await response.text();
  const meta = extractOgMetadata(html);
  const article = findArticleJsonLd(html);

  const title =
    (typeof article?.headline === 'string' ? decodeHtmlEntities(article.headline) : null) ??
    meta.title;

  if (!title) {
    return { ok: false, error: 'Não foi possível encontrar um título nessa página.' };
  }

  const description =
    (typeof article?.description === 'string' ? decodeHtmlEntities(article.description) : null) ??
    meta.description;

  const publishedRaw =
    (typeof article?.datePublished === 'string' ? article.datePublished : null) ?? meta.publishedAt;
  const publishedAt = publishedRaw ? new Date(publishedRaw) : null;

  const articleBody = extractArticleBodyHtml(html, article);
  const imageSource =
    articleBody && /<img\b/i.test(articleBody) ? articleBody : extractMainHtml(html);
  const candidateImages = extractAllImages(imageSource, parsedUrl.toString());
  const candidateCovers = [
    extractJsonLdImage(article, parsedUrl.toString()),
    meta.image ? absoluteUrl(meta.image, parsedUrl.toString()) : null,
  ].filter((value): value is string => Boolean(value));

  // Valida cada foto antes de gravar: o que não responde como imagem fica de fora.
  const checked = new Set(
    await filterReachablePhotos([...new Set([...candidateCovers, ...candidateImages])]),
  );
  const images = candidateImages.filter((url) => checked.has(url));
  const media = extractLinkedMedia(imageSource, parsedUrl.toString()).filter(
    (item) => item.kind !== 'image' || checked.has(item.url),
  );
  const cover = candidateCovers.find((url) => checked.has(url)) ?? images[0] ?? null;

  let contentHtml = articleBody
    ? sanitizeImportedHtml(articleBody, parsedUrl.toString())
    : description
      ? '<p>' + escapeHtml(description) + '</p>'
      : '';

  contentHtml = stripImagesFromContent(contentHtml);
  contentHtml = appendImageGallery(
    contentHtml,
    images.filter((url) => url !== cover),
  );

  if (!contentHtml.trim()) {
    return {
      ok: false,
      error:
        'A página foi encontrada, mas o corpo da notícia não pôde ser extraído. Tente novamente mais tarde.',
    };
  }

  return {
    ok: true,
    title: title.trim(),
    description: description?.trim() || null,
    image: cover,
    contentHtml,
    images,
    media,
    publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
  };
}
