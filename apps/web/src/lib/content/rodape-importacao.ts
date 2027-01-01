const PARAGRAFO_RE = /<p\b[^>]*>((?:(?!<\/p>)[\s\S])*)<\/p>/gi;

/**
 * Tira da leitura o rodapé "Fonte original: <url>" (ou "Importado de
 * <link>", nas matérias antigas). Ele continua guardado na notícia, porque
 * é por ele que a sincronização reconhece a matéria já importada do Wix;
 * só não aparece para quem lê (Luís, 01/01/2027).
 */
export function semRodapeDeImportacao(html: string): string {
  return html
    .replace(PARAGRAFO_RE, (paragrafo: string, inner: string) => {
      const texto = inner.replace(/<[^>]*>|&nbsp;/g, ' ').trim();
      const rodape =
        /^fonte original:/i.test(texto) || (/^importado de\b/i.test(texto) && /<a\b/i.test(inner));
      return rodape ? '' : paragrafo;
    })
    .trim();
}
