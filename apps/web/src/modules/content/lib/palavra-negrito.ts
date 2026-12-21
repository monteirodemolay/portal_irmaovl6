/**
 * Negrito por asteriscos na Palavra do Venerável (Luís, 21/12/2026):
 * *texto* e **texto** viram negrito no site e no Portal. Um asterisco
 * sozinho, sem par, continua como está. Recebe texto já escapado (ou HTML
 * sem tags dentro do trecho) e só troca os pares que abrem e fecham colados
 * a uma letra, para não pegar "5 * 3" nem notas de rodapé.
 */
export function negritoPorAsteriscos(textoEscapado: string): string {
  return textoEscapado
    .replace(/\*\*(?=[^\s*])([^*<>\n]*?[^\s*])\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?=[^\s*])([^*<>\n]*?[^\s*])\*(?![*\w])/g, '$1<strong>$2</strong>');
}

/** Caminho inverso, ao reabrir a Palavra no formulário: negrito vira **texto**. */
export function negritoParaAsteriscos(html: string): string {
  return html.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _tag: string, inner: string) => {
    const limpo = inner.trim();
    return limpo ? `**${inner}**` : inner;
  });
}

const TAGS_DE_BLOCO = new Set([
  'P', 'DIV', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'TR', 'SECTION', 'ARTICLE',
]);

function pesoNegrito(elemento: Element): boolean | null {
  const estilo = (elemento.getAttribute('style') ?? '').toLowerCase();
  const peso = /font-weight\s*:\s*([a-z0-9]+)/.exec(estilo)?.[1];
  if (peso) {
    if (peso === 'bold' || peso === 'bolder') return true;
    if (peso === 'normal' || peso === 'lighter') return false;
    const numero = Number(peso);
    if (!Number.isNaN(numero)) return numero >= 600;
  }
  if (elemento.tagName === 'B' || elemento.tagName === 'STRONG') return true;
  return null;
}

/**
 * Texto colado do Word, Google Docs ou e-mail: o negrito entra na caixa
 * como **texto**, para o autor ver onde está; o resto vira texto simples,
 * com uma linha em branco entre os parágrafos, como a caixa pede.
 */
export function htmlColadoParaTexto(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');

  const percorrer = (no: Node, negritoPai: boolean): string => {
    if (no.nodeType === Node.TEXT_NODE) return (no.textContent ?? '').replace(/\s+/g, ' ');
    if (no.nodeType !== Node.ELEMENT_NODE) return '';
    const elemento = no as Element;
    if (['SCRIPT', 'STYLE', 'META', 'TITLE'].includes(elemento.tagName)) return '';
    if (elemento.tagName === 'BR') return '\n';
    const negrito = pesoNegrito(elemento) ?? negritoPai;
    let dentro = Array.from(elemento.childNodes)
      .map((filho) => percorrer(filho, negrito))
      .join('');
    const bloco = TAGS_DE_BLOCO.has(elemento.tagName);
    if (negrito && (!negritoPai || bloco)) {
      // Os espaços ficam por fora dos asteriscos, para o par fechar colado
      // à palavra e virar negrito.
      const miolo = dentro.trim();
      if (miolo && !miolo.includes('\n') && !/^\*\*[\s\S]*\*\*$/.test(miolo)) {
        const antes = /^\s*/.exec(dentro)?.[0] ?? '';
        const depois = /\s*$/.exec(dentro)?.[0] ?? '';
        dentro = `${antes}**${miolo}**${depois}`;
      }
    }
    return bloco ? `\n\n${dentro}\n\n` : dentro;
  };

  return percorrer(doc.body, false)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
