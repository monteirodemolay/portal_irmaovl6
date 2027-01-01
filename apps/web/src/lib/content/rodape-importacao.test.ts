import { describe, expect, it } from 'vitest';
import { semRodapeDeImportacao } from './rodape-importacao';

describe('semRodapeDeImportacao', () => {
  it('tira o rodapé de importação, novo e antigo, e mantém o texto', () => {
    const link = '<a href="https://www.vl6.com.br/post/x">https://www.vl6.com.br/post/x</a>';
    expect(semRodapeDeImportacao(`<p>Texto.</p>\n<p><em>Fonte original: ${link}.</em></p>`)).toBe(
      '<p>Texto.</p>',
    );
    expect(
      semRodapeDeImportacao(
        `<p>Texto.</p><p>Importado de ${link}</p><div data-news-gallery="true"></div>`,
      ),
    ).toBe('<p>Texto.</p><div data-news-gallery="true"></div>');
  });

  it('não mexe em parágrafo de leitura', () => {
    const html =
      '<p>A fonte original: o arquivo da Loja.</p><p>Importado de Portugal, o malhete é de 1950.</p>';
    expect(semRodapeDeImportacao(html)).toBe(html);
  });
});
