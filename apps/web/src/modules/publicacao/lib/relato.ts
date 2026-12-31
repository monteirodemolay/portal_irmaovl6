import { appendGalleryImages } from '@/modules/content/lib/news-gallery-html';

/**
 * O relato é escrito como texto comum; a notícia guarda HTML. Estas funções
 * fazem a ida e a volta sem perder a galeria de fotos da matéria.
 */

const GALERIA = /<div data-news-gallery="true">[\s\S]*?<\/div>/i;

function escapar(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function desescapar(html: string): string {
  return html
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Linha em branco separa parágrafos; quebra simples continua no parágrafo. */
export function textoParaHtml(texto: string): string {
  return texto
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((paragrafo) => paragrafo.trim())
    .filter(Boolean)
    .map((paragrafo) => `<p>${escapar(paragrafo).replace(/\n/g, '<br />')}</p>`)
    .join('\n');
}

export interface RelatoLido {
  texto: string;
  /** Bloco de fotos da matéria, guardado à parte. */
  galeria: string;
  /** Tem formatação (negrito, links, títulos) que o texto comum perderia. */
  formatado: boolean;
}

export function lerRelato(html: string): RelatoLido {
  const galeria = GALERIA.exec(html)?.[0] ?? '';
  const corpo = html.replace(galeria, '').trim();
  const semSimples = corpo.replace(/<\/?p>|<br\s*\/?>/gi, '');
  if (/<[a-z!/]/i.test(semSimples)) return { texto: corpo, galeria, formatado: true };
  return {
    texto: desescapar(
      corpo
        .replace(/\s*<br\s*\/?>\s*/gi, '\n')
        .replace(/<\/p>\s*/gi, '\n\n')
        .replace(/<p>/gi, ''),
    ).trim(),
    galeria,
    formatado: false,
  };
}

/** Relato com formatação volta como está; texto comum vira parágrafos. */
export function montarRelato(texto: string, galeria: string, formatado: boolean): string {
  const corpo = formatado ? texto.trim() : textoParaHtml(texto);
  return [corpo, galeria].filter(Boolean).join('\n');
}

/** Só o texto, para prévias e para o WhatsApp. */
export function textoDoRelato(html: string): string {
  const { texto, formatado } = lerRelato(html);
  if (!formatado) return texto;
  return desescapar(
    texto
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|h[1-6]|li|blockquote|div)>/gi, '\n\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function urlsDaGaleria(html: string): string[] {
  const { galeria } = lerRelato(html);
  return [...galeria.matchAll(/<img\b[^>]*\bsrc\s*=\s*"([^"]*)"/gi)].map((m) =>
    desescapar(m[1] ?? ''),
  );
}

/** Troca, na galeria da matéria, só as fotos do acontecimento; as outras ficam. */
export function trocarFotosDaNoticia(
  html: string,
  doAcontecimento: string[],
  escolhidas: string[],
): string {
  const { galeria } = lerRelato(html);
  const outras = urlsDaGaleria(html).filter((url) => !doAcontecimento.includes(url));
  const corpo = (galeria ? html.replace(galeria, '') : html).trim();
  return appendGalleryImages(corpo, [...escolhidas, ...outras]);
}
