/**
 * Conversor Ricos (formato do Blog do Wix) → HTML público.
 *
 * As matérias do site público são lidas direto do Wix (decisão de Luís,
 * 16/12/2026: nada do site público no Firestore). O Wix devolve o texto em
 * Ricos; aqui ele vira HTML simples, só com as marcas que o jornal usa.
 * Todo texto é escapado e só sai link https; o resultado ainda passa pelo
 * `sanitizePublicHtml` antes de ir à página.
 */

export interface RicosNode {
  type?: string;
  nodes?: RicosNode[];
  textData?: { text?: string; decorations?: RicosDecoration[] };
  headingData?: { level?: number; textStyle?: RicosTextStyle };
  paragraphData?: { textStyle?: RicosTextStyle };
  imageData?: {
    image?: { src?: { id?: string; url?: string }; width?: number; height?: number };
    altText?: string;
    caption?: string;
  };
  galleryData?: {
    items?: { image?: { media?: { src?: { id?: string; url?: string } }; altText?: string } }[];
  };
  videoData?: { video?: { src?: { url?: string } } };
  linkPreviewData?: { link?: { url?: string }; title?: string };
  [key: string]: unknown;
}

interface RicosDecoration {
  type?: string;
  linkData?: { link?: { url?: string } };
  fontWeightValue?: number;
}

interface RicosTextStyle {
  textAlignment?: string;
}

const WIX_MEDIA = 'https://static.wixstatic.com/media/';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Endereço público de uma mídia do Wix: aceita id solto, wix:image:// ou https. */
export function wixMediaUrl(value: string | undefined | null): string | null {
  if (!value) return null;
  const raw = value.trim();
  if (!raw) return null;
  if (raw.startsWith('https://')) return raw;
  if (raw.startsWith('http://')) return null;
  const wixUri = raw.match(/^wix:image:\/\/v1\/([^/#]+)/);
  const id = wixUri ? wixUri[1]! : raw;
  if (!/^[\w.~-]+$/.test(id)) return null;
  return `${WIX_MEDIA}${id}`;
}

function safeLink(url: string | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('mailto:')) return trimmed;
  if (trimmed.startsWith('http://')) return `https://${trimmed.slice(7)}`;
  return null;
}

function alignClass(style: RicosTextStyle | undefined): string {
  const align = style?.textAlignment;
  if (align === 'CENTER') return ' class="txt-center"';
  if (align === 'JUSTIFY') return ' class="txt-justify"';
  if (align === 'RIGHT') return ' class="txt-right"';
  return '';
}

function renderText(node: RicosNode): string {
  let html = escapeHtml(node.textData?.text ?? '').replace(/\n/g, '<br>');
  if (!html) return '';
  for (const decoration of node.textData?.decorations ?? []) {
    switch (decoration.type) {
      case 'BOLD':
        if (decoration.fontWeightValue === undefined || decoration.fontWeightValue >= 600) {
          html = `<strong>${html}</strong>`;
        }
        break;
      case 'ITALIC':
        html = `<em>${html}</em>`;
        break;
      case 'UNDERLINE':
        html = `<u>${html}</u>`;
        break;
      case 'LINK': {
        const href = safeLink(decoration.linkData?.link?.url);
        if (href) html = `<a href="${escapeHtml(href)}" rel="noopener" target="_blank">${html}</a>`;
        break;
      }
      default:
        break;
    }
  }
  return html;
}

function renderChildren(nodes: RicosNode[] | undefined): string {
  return (nodes ?? []).map(renderNode).join('');
}

function renderImage(src: string | null, alt: string, width?: number, height?: number): string {
  if (!src) return '';
  const size = width && height ? ` width="${width}" height="${height}"` : '';
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy"${size}>`;
}

export function renderNode(node: RicosNode): string {
  switch (node.type) {
    case 'TEXT':
      return renderText(node);
    case 'PARAGRAPH': {
      const inner = renderChildren(node.nodes);
      // Parágrafos vazios são só espaçamento no editor do Wix.
      if (!inner.trim()) return '';
      return `<p${alignClass(node.paragraphData?.textStyle)}>${inner}</p>`;
    }
    case 'HEADING': {
      const level = Math.min(Math.max(node.headingData?.level ?? 2, 2), 4);
      const inner = renderChildren(node.nodes);
      return inner.trim() ? `<h${level}>${inner}</h${level}>` : '';
    }
    case 'BLOCKQUOTE':
      return `<blockquote>${renderChildren(node.nodes)}</blockquote>`;
    case 'BULLETED_LIST':
      return `<ul>${renderChildren(node.nodes)}</ul>`;
    case 'ORDERED_LIST':
      return `<ol>${renderChildren(node.nodes)}</ol>`;
    case 'LIST_ITEM':
      return `<li>${renderChildren(node.nodes).replace(/^<p[^>]*>|<\/p>$/g, '')}</li>`;
    case 'DIVIDER':
      return '<hr>';
    case 'IMAGE': {
      const image = node.imageData?.image;
      const img = renderImage(
        wixMediaUrl(image?.src?.id ?? image?.src?.url),
        node.imageData?.altText ?? '',
        image?.width,
        image?.height,
      );
      return img ? `<figure>${img}</figure>` : '';
    }
    case 'GALLERY': {
      const items = (node.galleryData?.items ?? [])
        .map((item) => {
          const src = item.image?.media?.src;
          return renderImage(wixMediaUrl(src?.id ?? src?.url), item.image?.altText ?? '');
        })
        .filter(Boolean);
      return items.length ? `<div class="galeria">${items.join('')}</div>` : '';
    }
    case 'VIDEO': {
      const href = safeLink(node.videoData?.video?.src?.url);
      return href
        ? `<p><a href="${escapeHtml(href)}" rel="noopener" target="_blank">Assistir ao vídeo</a></p>`
        : '';
    }
    case 'LINK_PREVIEW': {
      const href = safeLink(node.linkPreviewData?.link?.url);
      if (!href) return '';
      const label = escapeHtml(node.linkPreviewData?.title || href);
      return `<p><a href="${escapeHtml(href)}" rel="noopener" target="_blank">${label}</a></p>`;
    }
    default:
      // Tipos sem uso no jornal (HTML embutido, enquete, tabela de preços…)
      // ficam de fora em vez de arriscar conteúdo não revisado.
      return node.nodes ? renderChildren(node.nodes) : '';
  }
}

export function ricosToHtml(content: { nodes?: RicosNode[] } | null | undefined): string {
  return renderChildren(content?.nodes);
}

/** Primeira imagem do texto (capa da matéria quando o post não tem capa). */
export function firstRicosImage(content: { nodes?: RicosNode[] } | null | undefined): string | null {
  for (const node of content?.nodes ?? []) {
    if (node.type === 'IMAGE') {
      return wixMediaUrl(node.imageData?.image?.src?.id ?? node.imageData?.image?.src?.url);
    }
  }
  return null;
}

/**
 * Corta do HTML a imagem de abertura e o lead em itálico quando eles
 * repetem a capa e o resumo, que a página já mostra no topo.
 */
export function stripLeadDuplicates(html: string, coverUrl: string | null, excerpt: string): string {
  let out = html;
  if (coverUrl) {
    const id = coverUrl.split('/').pop() ?? '';
    const first = out.match(/^<figure><img src="([^"]+)"[^>]*><\/figure>/);
    if (first && id && first[1]!.includes(id)) out = out.slice(first[0].length);
  }
  const lead = out.match(/^<p[^>]*><em>([\s\S]*?)<\/em><\/p>/);
  if (lead && excerpt && lead[1]!.replace(/<[^>]+>/g, '').trim() === escapeHtml(excerpt.trim())) {
    out = out.slice(lead[0].length);
  }
  return out;
}

const INSTAGRAM_RE = /https?:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(reel|reels|p)\/([\w-]{5,40})/i;

/**
 * Endereço de incorporação do primeiro Reels/post do Instagram citado na
 * matéria (link no texto, prévia de link, vídeo ou incorporação). Basta
 * colar o link do Reels no post do Wix para o vídeo aparecer no site.
 */
export function instagramEmbedDe(content: { nodes?: RicosNode[] } | null | undefined): string | null {
  const stack = [...(content?.nodes ?? [])];
  while (stack.length) {
    const node = stack.shift()!;
    const candidatos: (string | undefined)[] = [
      node.linkPreviewData?.link?.url,
      node.videoData?.video?.src?.url,
      (node as { embedData?: { src?: string } }).embedData?.src,
      ...(node.textData?.decorations ?? []).map((d) => d.linkData?.link?.url),
      node.textData?.text,
    ];
    for (const url of candidatos) {
      const match = url?.match(INSTAGRAM_RE);
      if (match) {
        const tipo = match[1]!.toLowerCase() === 'p' ? 'p' : 'reel';
        return `https://www.instagram.com/${tipo}/${match[2]}/embed`;
      }
    }
    stack.push(...(node.nodes ?? []));
  }
  return null;
}
