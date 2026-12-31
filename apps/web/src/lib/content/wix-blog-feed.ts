/**
 * Leitura do feed RSS público do blog do site institucional (Wix), usado
 * pela sincronização automática de notícias com o Portal. O feed é público,
 * não exige chave do Wix e já informa a categoria de cada matéria, o que
 * permite separar "Notícias" da "Palavra do Venerável".
 */

export const WIX_BLOG_FEED_URL = 'https://www.vl6.com.br/blog-feed.xml';
export const WIX_NEWS_CATEGORY = 'Notícias';
export const WIX_PALAVRA_CATEGORY = 'Palavra do Venerável';

export interface WixFeedItem {
  title: string;
  link: string;
  categories: string[];
  publishedAt: Date | null;
  /** ID do post no Wix, quando a lista vem da API (o RSS não o traz). */
  wixPostId?: string;
}

function decodeEntities(value: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-zA-Z]+);/g, (match, name: string) => named[name] ?? match);
}

function readText(raw: string): string {
  const cdata = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return (cdata ? cdata[1]! : decodeEntities(raw)).trim();
}

function readTag(block: string, tag: string): string | null {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
  return match ? readText(match[1]!) : null;
}

function readAllTags(block: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g');
  return [...block.matchAll(regex)].map((match) => readText(match[1]!)).filter(Boolean);
}

/** Extrai os itens do RSS do Wix. Itens sem título ou link são ignorados. */
export function parseWixBlogFeed(xml: string): WixFeedItem[] {
  const items: WixFeedItem[] = [];
  for (const match of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = match[1]!;
    const title = readTag(block, 'title');
    const link = readTag(block, 'link');
    if (!title || !link) continue;
    const pubDate = readTag(block, 'pubDate');
    const parsedDate = pubDate ? new Date(pubDate) : null;
    items.push({
      title,
      link,
      categories: readAllTags(block, 'category'),
      publishedAt: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null,
    });
  }
  return items;
}

function hasCategory(item: WixFeedItem, categoria: string): boolean {
  const target = categoria.normalize('NFC').toLowerCase();
  return item.categories.some((category) => category.normalize('NFC').toLowerCase() === target);
}

/** Só as matérias da categoria "Notícias". */
export function isWixNewsItem(item: WixFeedItem): boolean {
  return hasCategory(item, WIX_NEWS_CATEGORY);
}

/** Só as matérias da categoria "Palavra do Venerável", editoria separada. */
export function isWixPalavraItem(item: WixFeedItem): boolean {
  return hasCategory(item, WIX_PALAVRA_CATEGORY);
}

/**
 * Normaliza um link de matéria do vl6.com.br para comparação: o feed traz o
 * caminho codificado (`%C3%A7`) e a importação manual costuma gravar o link
 * como foi colado (`ç`). Ignora protocolo, `www.`, barra final, query e
 * fragmento.
 */
export function normalizeWixPostUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    let path = url.pathname;
    try {
      path = decodeURIComponent(path);
    } catch {
      // Mantém o caminho como veio quando a codificação estiver quebrada.
    }
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    return `${host}${path.replace(/\/+$/, '')}`.normalize('NFC').toLowerCase();
  } catch {
    return null;
  }
}
