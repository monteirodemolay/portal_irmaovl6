/**
 * Publicação controlada Portal do Irmão → Portal público (vl6.com.br/Wix).
 *
 * Este módulo é puro e testável: portão editorial, serializador de lista
 * branca e conversor HTML → Ricos. Nenhum campo interno (autorId, evento,
 * metadados, EXIF, comentários) atravessa o serializador: o objeto público
 * nasce novo, só com os campos nomeados aqui. Avisos internos, Irmãos,
 * cartas, conhecimento e administração nem têm caminho para cá, porque o
 * sincronizador só aceita `News` publicada em categoria pública.
 */

export const WIX_PUBLIC_CATEGORIES = ['Notícias', 'Palavra do Venerável'] as const;
export type WixPublicCategory = (typeof WIX_PUBLIC_CATEGORIES)[number];

export interface PublicPublishableNews {
  titulo: string;
  subtitulo: string | null;
  slug: string;
  imagemCapaUrl: string | null;
  conteudoHtml: string;
  conteudoPublicoHtml?: string | null;
  categoria: string;
  publicado: boolean;
  dataPublicacao: Date | null;
  publicarPortalPublico?: boolean;
  /** Escolha de "Onde sai": notícia só para os Irmãos, fora do Site da Loja. */
  foraDoSite?: boolean;
  deletedAt?: Date | null;
}

export interface PublicNewsPayload {
  titulo: string;
  subtitulo: string | null;
  slug: string;
  categoria: WixPublicCategory;
  conteudoHtml: string;
  imagemCapaUrl: string | null;
  dataPublicacao: string | null;
}

function normalizeLabel(value: string): string {
  return value.normalize('NFC').trim().toLocaleLowerCase('pt-BR');
}

/** Categoria pública canônica, ou `null` quando a categoria não pode sair. */
export function publicCategoryOf(categoria: string): WixPublicCategory | null {
  const target = normalizeLabel(categoria);
  return WIX_PUBLIC_CATEGORIES.find((category) => normalizeLabel(category) === target) ?? null;
}

export type PublicGateResult =
  { ok: true; categoria: WixPublicCategory } | { ok: false; reason: string };

/**
 * Portão editorial: Notícias e Palavra do Venerável são sempre públicas,
 * nos dois lugares (Portal do Irmão e vl6.com.br), sem marcação nem
 * aprovação extra. Rascunho não sai; publicou, sincroniza. Qualquer outra
 * categoria não sai. O campo legado `publicarPortalPublico` não bloqueia
 * esses tipos.
 */
export function evaluatePublicGate(news: PublicPublishableNews): PublicGateResult {
  if (news.deletedAt) return { ok: false, reason: 'Notícia excluída no Portal.' };
  const categoria = publicCategoryOf(news.categoria);
  if (!categoria) {
    return {
      ok: false,
      reason: `Categoria "${news.categoria}" não é pública. Só Notícias e Palavra do Venerável saem para o vl6.com.br.`,
    };
  }
  if (!news.publicado) {
    return { ok: false, reason: 'Aguardando publicação no Portal para sair no vl6.com.br.' };
  }
  if (news.foraDoSite) {
    return { ok: false, reason: 'Só para os Irmãos: a Gestão escolheu não levar ao Site da Loja.' };
  }
  if (!news.titulo.trim()) return { ok: false, reason: 'Notícia sem título.' };
  const conteudo = news.conteudoPublicoHtml?.trim() || news.conteudoHtml.trim();
  if (!conteudo) return { ok: false, reason: 'Notícia sem texto para o Portal público.' };
  return { ok: true, categoria };
}

const SOURCE_FOOTER_RE = /<p\b[^>]*>\s*(?:<em>)?\s*(?:Importado de|Fonte original:)[\s\S]*?<\/p>/gi;

function httpsUrlOrNull(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Serializador de lista branca. Se houver texto público separado, ele é o
 * texto que sai; sem ele, sai o texto da notícia (a tela avisa isso).
 * O rodapé "Fonte original" de matéria importada do próprio Wix nunca volta
 * para o Wix, para não criar laço nem link duplicado.
 */
export function serializePublicNews(news: PublicPublishableNews): PublicNewsPayload | null {
  const gate = evaluatePublicGate(news);
  if (!gate.ok) return null;
  const conteudoHtml = (news.conteudoPublicoHtml?.trim() || news.conteudoHtml)
    .replace(SOURCE_FOOTER_RE, '')
    .trim();
  if (!conteudoHtml) return null;
  return {
    titulo: news.titulo.trim().slice(0, 200),
    subtitulo: news.subtitulo?.trim() ? news.subtitulo.trim().slice(0, 500) : null,
    slug: news.slug.trim().slice(0, 100),
    categoria: gate.categoria,
    conteudoHtml,
    imagemCapaUrl: httpsUrlOrNull(news.imagemCapaUrl),
    dataPublicacao: news.dataPublicacao ? news.dataPublicacao.toISOString() : null,
  };
}

/** URLs https de imagens do conteúdo, na ordem, sem repetir. */
export function extractPublicImageUrls(html: string): string[] {
  const urls: string[] = [];
  for (const match of html.matchAll(/<img\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1/gi)) {
    const url = httpsUrlOrNull((match[2] ?? '').replace(/&amp;/g, '&'));
    if (url && !urls.includes(url)) urls.push(url);
  }
  return urls;
}

export interface RicosImageRef {
  id: string;
  width?: number;
  height?: number;
}

export type RicosNode = Record<string, unknown> & { type: string; nodes?: RicosNode[] };

interface Decoration {
  type: string;
  [key: string]: unknown;
}

function decodeEntities(value: string): string {
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  };
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-zA-Z]+);/g, (match, name: string) => named[name] ?? match);
}

function attr(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, 'i'));
  return match ? decodeEntities(match[2] ?? '') : null;
}

function textNode(text: string, decorations: Decoration[]): RicosNode {
  return { type: 'TEXT', textData: { text, decorations } };
}

function paragraphNode(children: RicosNode[]): RicosNode {
  return {
    type: 'PARAGRAPH',
    nodes: children,
    paragraphData: { textStyle: { textAlignment: 'AUTO' } },
  };
}

const SPACER: RicosNode = { type: 'PARAGRAPH' };

/**
 * Inline HTML → nós TEXT com decorações Ricos (negrito, itálico, sublinhado,
 * tachado e link). Tags desconhecidas são ignoradas mantendo o texto.
 */
function inlineNodes(html: string): RicosNode[] {
  const nodes: RicosNode[] = [];
  const stack: Decoration[] = [];
  const tokenRe = /<(\/?)(strong|b|em|i|u|s|a|br)\b([^>]*)>|([^<]+)/gi;
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(html)) !== null) {
    if (match[4] !== undefined) {
      const text = decodeEntities(match[4]).replace(/\s+/g, ' ');
      if (text) nodes.push(textNode(text, [...stack]));
      continue;
    }
    const closing = match[1] === '/';
    const tag = (match[2] ?? '').toLowerCase();
    if (tag === 'br') {
      if (!closing) nodes.push(textNode(' ', [...stack]));
      continue;
    }
    const attrs = match[3] ?? '';
    const decorationFor = (): Decoration | null => {
      if (tag === 'strong' || tag === 'b') return { type: 'BOLD', fontWeightValue: 700 };
      if (tag === 'em' || tag === 'i') return { type: 'ITALIC', italicData: true };
      if (tag === 'u') return { type: 'UNDERLINE' };
      if (tag === 's') return { type: 'STRIKETHROUGH', strikethroughData: true };
      if (tag === 'a') {
        const href = attr(attrs, 'href');
        const url = href ? httpsUrlOrNull(href) : null;
        return url ? { type: 'LINK', linkData: { link: { url, target: 'BLANK' } } } : null;
      }
      return null;
    };
    if (closing) {
      const type =
        tag === 'strong' || tag === 'b'
          ? 'BOLD'
          : tag === 'em' || tag === 'i'
            ? 'ITALIC'
            : tag === 'u'
              ? 'UNDERLINE'
              : tag === 's'
                ? 'STRIKETHROUGH'
                : 'LINK';
      const index = stack.map((item) => item.type).lastIndexOf(type ?? '');
      if (index >= 0) stack.splice(index, 1);
    } else {
      const decoration = decorationFor();
      if (decoration) stack.push(decoration);
    }
  }
  // Remove espaços só nas pontas do bloco, preservando os internos.
  if (nodes.length > 0) {
    const first = nodes[0]!.textData as { text: string };
    first.text = first.text.replace(/^\s+/, '');
    const last = nodes[nodes.length - 1]!.textData as { text: string };
    last.text = last.text.replace(/\s+$/, '');
  }
  return nodes.filter((node) => ((node.textData as { text: string }).text ?? '') !== '');
}

function imageNode(ref: RicosImageRef, altText: string): RicosNode {
  return {
    type: 'IMAGE',
    nodes: [],
    imageData: {
      containerData: { width: { size: 'CONTENT' }, alignment: 'CENTER' },
      image: { src: { id: ref.id }, width: ref.width ?? 1200, height: ref.height ?? 800 },
      altText,
    },
  };
}

function galleryNode(refs: RicosImageRef[]): RicosNode {
  return {
    type: 'GALLERY',
    nodes: [],
    galleryData: {
      containerData: { width: { size: 'CONTENT' }, alignment: 'CENTER', textWrap: true },
      items: refs.map((ref) => ({
        image: {
          media: {
            src: { id: ref.id },
            width: ref.width ?? 1200,
            height: ref.height ?? 800,
          },
        },
      })),
      options: {
        layout: {
          type: 'GRID',
          horizontalScroll: false,
          orientation: 'COLUMNS',
          numberOfColumns: 3,
        },
        item: { ratio: 1, crop: 'FILL' },
        thumbnails: { placement: 'NONE' },
      },
    },
  };
}

/**
 * HTML editorial → Ricos, no padrão jornalístico do Portal VL6: parágrafos
 * espaçados (parágrafo vazio entre blocos, como o Ricos exige), intertítulos
 * h2/h3, citação, listas, imagem e galeria. Imagens só entram quando já
 * importadas para a mídia do Wix (`images`); imagem sem importação é omitida
 * sem quebrar o texto. Scripts, estilos e embeds nunca atravessam.
 */
export function htmlToRicos(
  html: string,
  images: ReadonlyMap<string, RicosImageRef> = new Map(),
): { nodes: RicosNode[] } {
  const cleaned = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '');

  const blocks: RicosNode[] = [];
  const blockRe =
    /<div\b[^>]*data-news-gallery="true"[^>]*>([\s\S]*?)<\/div>|<(h[1-6]|p|blockquote|ul|ol|figure)\b[^>]*>([\s\S]*?)<\/\2>|<hr\b[^>]*>|<img\b([^>]*)>/gi;
  let match: RegExpExecArray | null;
  let consumedUpTo = 0;

  const pushLooseText = (fragment: string) => {
    const text = fragment.replace(/<[^>]+>/g, ' ').trim();
    if (!text) return;
    const children = inlineNodes(fragment);
    if (children.length > 0) blocks.push(paragraphNode(children));
  };

  while ((match = blockRe.exec(cleaned)) !== null) {
    pushLooseText(cleaned.slice(consumedUpTo, match.index));
    consumedUpTo = blockRe.lastIndex;

    if (match[1] !== undefined) {
      // Galeria da notícia: vira GALLERY do Ricos (ou imagem única).
      const refs = extractPublicImageUrls(match[1])
        .map((url) => images.get(url))
        .filter((ref): ref is RicosImageRef => Boolean(ref));
      if (refs.length === 1) blocks.push(imageNode(refs[0]!, ''));
      else if (refs.length > 1) blocks.push(galleryNode(refs));
      continue;
    }
    if (match[4] !== undefined) {
      const src = attr(match[4], 'src');
      const url = src ? httpsUrlOrNull(src) : null;
      const ref = url ? images.get(url) : undefined;
      if (ref) blocks.push(imageNode(ref, attr(match[4], 'alt') ?? ''));
      continue;
    }
    const tag = (match[2] ?? '').toLowerCase();
    const inner = match[3] ?? '';
    if (!tag) {
      blocks.push({
        type: 'DIVIDER',
        dividerData: { lineStyle: 'SINGLE', width: 'LARGE', alignment: 'CENTER' },
      });
      continue;
    }
    if (tag.startsWith('h')) {
      const children = inlineNodes(inner);
      if (children.length > 0) {
        blocks.push({
          type: 'HEADING',
          nodes: children,
          headingData: {
            level: Math.min(3, Math.max(2, Number(tag[1]))),
            textStyle: { textAlignment: 'AUTO' },
          },
        });
      }
      continue;
    }
    if (tag === 'blockquote') {
      const paragraphs = [...inner.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((item) =>
        paragraphNode(inlineNodes(item[1] ?? '')),
      );
      const children = paragraphs.length > 0 ? paragraphs : [paragraphNode(inlineNodes(inner))];
      if (children.some((child) => (child.nodes?.length ?? 0) > 0)) {
        blocks.push({ type: 'BLOCKQUOTE', nodes: children, blockquoteData: { indentation: 1 } });
      }
      continue;
    }
    if (tag === 'ul' || tag === 'ol') {
      const items = [...inner.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)]
        .map((item) => inlineNodes(item[1] ?? ''))
        .filter((children) => children.length > 0)
        .map((children) => ({ type: 'LIST_ITEM', nodes: [paragraphNode(children)] }));
      if (items.length > 0) {
        blocks.push(
          tag === 'ul'
            ? { type: 'BULLETED_LIST', nodes: items, bulletedListData: { indentation: 0 } }
            : { type: 'ORDERED_LIST', nodes: items, orderedListData: { indentation: 0 } },
        );
      }
      continue;
    }
    if (tag === 'figure') {
      const imgMatch = inner.match(/<img\b([^>]*)>/i);
      const src = imgMatch ? attr(imgMatch[1] ?? '', 'src') : null;
      const url = src ? httpsUrlOrNull(src) : null;
      const ref = url ? images.get(url) : undefined;
      const caption = inner.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1];
      const alt = caption
        ? decodeEntities(caption.replace(/<[^>]+>/g, '')).trim()
        : imgMatch
          ? (attr(imgMatch[1] ?? '', 'alt') ?? '')
          : '';
      if (ref) blocks.push(imageNode(ref, alt));
      continue;
    }
    // p: pode conter imagem solta dentro do parágrafo.
    const imgOnly = inner.trim().match(/^<img\b([^>]*)>$/i);
    if (imgOnly) {
      const src = attr(imgOnly[1] ?? '', 'src');
      const url = src ? httpsUrlOrNull(src) : null;
      const ref = url ? images.get(url) : undefined;
      if (ref) blocks.push(imageNode(ref, attr(imgOnly[1] ?? '', 'alt') ?? ''));
      continue;
    }
    const children = inlineNodes(inner.replace(/<img\b[^>]*>/gi, ''));
    if (children.length > 0) blocks.push(paragraphNode(children));
  }
  pushLooseText(cleaned.slice(consumedUpTo));

  const nodes: RicosNode[] = [];
  blocks.forEach((block, index) => {
    if (index > 0) nodes.push({ ...SPACER });
    nodes.push(block);
  });
  return { nodes };
}
