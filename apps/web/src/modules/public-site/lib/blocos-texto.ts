import type { BlocoTexto } from './site-content';

/**
 * Edição dos textos longos (História, A Maçonaria) numa caixa de texto
 * simples, sem editor complicado:
 *   ## Título de seção
 *   > Citação em destaque
 *   - Item de lista
 * e parágrafos separados por uma linha em branco.
 */
export function blocosParaTexto(blocos: BlocoTexto[]): string {
  return blocos
    .map((b) => {
      if (b.tipo === 'titulo') return `## ${b.texto}`;
      if (b.tipo === 'citacao') return `> ${b.texto}`;
      if (b.tipo === 'item') return `- ${b.texto}`;
      return b.texto;
    })
    .join('\n\n');
}

export function textoParaBlocos(texto: string): BlocoTexto[] {
  const out: BlocoTexto[] = [];
  const paragrafos = texto.replace(/\r\n/g, '\n').split(/\n\s*\n/);
  for (const bruto of paragrafos) {
    const linhas = bruto.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!linhas.length) continue;
    // Itens em linhas seguidas viram vários itens.
    if (linhas.every((l) => l.startsWith('- '))) {
      for (const l of linhas) out.push({ tipo: 'item', texto: l.slice(2).trim() });
      continue;
    }
    const junto = linhas.join(' ');
    if (junto.startsWith('## ')) out.push({ tipo: 'titulo', texto: junto.slice(3).trim() });
    else if (junto.startsWith('> ')) out.push({ tipo: 'citacao', texto: junto.slice(2).trim() });
    else if (junto.startsWith('- ')) out.push({ tipo: 'item', texto: junto.slice(2).trim() });
    else out.push({ tipo: 'paragrafo', texto: junto });
  }
  return out.filter((b) => b.texto.length > 0);
}
