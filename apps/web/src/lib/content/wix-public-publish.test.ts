import { describe, expect, it } from 'vitest';
import {
  evaluatePublicGate,
  extractPublicImageUrls,
  htmlToRicos,
  serializePublicNews,
  type PublicPublishableNews,
} from './wix-public-publish';

const base: PublicPublishableNews = {
  titulo: 'Sessão magna reúne Irmãos',
  subtitulo: 'Resumo público',
  slug: 'sessao-magna',
  imagemCapaUrl: 'https://exemplo.com/capa.jpg',
  conteudoHtml: '<p>Texto interno completo.</p>',
  conteudoPublicoHtml: null,
  categoria: 'Notícias',
  publicado: true,
  dataPublicacao: new Date('2026-12-15T12:00:00Z'),
  publicarPortalPublico: true,
  deletedAt: null,
};

describe('portão editorial do Portal público', () => {
  it('Notícias e Palavra do Venerável vão sempre para os dois lugares, sem marcação', () => {
    expect(evaluatePublicGate({ ...base, publicarPortalPublico: false }).ok).toBe(true);
    expect(serializePublicNews({ ...base, publicarPortalPublico: undefined })).not.toBeNull();
    expect(
      evaluatePublicGate({ ...base, categoria: 'Palavra do Venerável', publicarPortalPublico: false })
        .ok,
    ).toBe(true);
  });

  it('só categorias públicas saem', () => {
    expect(evaluatePublicGate(base)).toEqual({ ok: true, categoria: 'Notícias' });
    expect(evaluatePublicGate({ ...base, categoria: ' palavra do venerável ' })).toEqual({
      ok: true,
      categoria: 'Palavra do Venerável',
    });
    for (const categoria of ['Avisos internos', 'Administração', 'Conhecimento', '']) {
      expect(evaluatePublicGate({ ...base, categoria }).ok).toBe(false);
    }
  });

  it('rascunho e excluída não saem', () => {
    expect(evaluatePublicGate({ ...base, publicado: false }).ok).toBe(false);
    expect(evaluatePublicGate({ ...base, deletedAt: new Date() }).ok).toBe(false);
  });
});

describe('serializador de lista branca', () => {
  it('expõe só os campos públicos nomeados', () => {
    const payload = serializePublicNews({
      ...base,
      // Campos internos que jamais podem atravessar.
      ...({ autorId: 'uid-secreto', eventId: 'e1', contagemVisualizacoes: 9 } as object),
    });
    expect(Object.keys(payload!).sort()).toEqual(
      ['categoria', 'conteudoHtml', 'dataPublicacao', 'imagemCapaUrl', 'slug', 'subtitulo', 'titulo'].sort(),
    );
    expect(JSON.stringify(payload)).not.toContain('uid-secreto');
  });

  it('prefere o texto público separado e remove o rodapé de fonte do Wix', () => {
    const payload = serializePublicNews({
      ...base,
      conteudoPublicoHtml:
        '<p>Versão pública.</p><p><em>Fonte original: <a href="https://www.vl6.com.br/post/x">x</a>.</em></p>',
    });
    expect(payload!.conteudoHtml).toBe('<p>Versão pública.</p>');
  });

  it('capa só https e imagens extraídas sem repetir', () => {
    expect(serializePublicNews({ ...base, imagemCapaUrl: 'http://exemplo.com/c.jpg' })!.imagemCapaUrl).toBeNull();
    expect(
      extractPublicImageUrls(
        '<img src="https://a.com/1.jpg"><img src="https://a.com/1.jpg"><img src="/api/archive-media/m1">',
      ),
    ).toEqual(['https://a.com/1.jpg']);
  });
});

describe('conversor HTML para Ricos', () => {
  it('parágrafos espaçados, intertítulo, negrito, itálico e link', () => {
    const { nodes } = htmlToRicos(
      '<p>Primeiro <strong>parágrafo</strong> com <em>ênfase</em> e <a href="https://vl6.com.br">link</a>.</p>' +
        '<h2>Intertítulo</h2><p>Segundo parágrafo.</p>',
    );
    expect(nodes.map((node) => node.type)).toEqual([
      'PARAGRAPH',
      'PARAGRAPH',
      'HEADING',
      'PARAGRAPH',
      'PARAGRAPH',
    ]);
    // Parágrafo espaçador vazio entre blocos (exigência do Ricos).
    expect(nodes[1]).toEqual({ type: 'PARAGRAPH' });
    expect((nodes[2]!.headingData as { level: number }).level).toBe(2);
    const texts = nodes[0]!.nodes!;
    expect(texts.map((node) => (node.textData as { text: string }).text)).toEqual([
      'Primeiro ',
      'parágrafo',
      ' com ',
      'ênfase',
      ' e ',
      'link',
      '.',
    ]);
    const decorations = texts.flatMap(
      (node) => (node.textData as { decorations: Array<{ type: string }> }).decorations,
    );
    expect(decorations.map((item) => item.type)).toEqual(['BOLD', 'ITALIC', 'LINK']);
  });

  it('citação e listas aninhadas no formato Ricos', () => {
    const { nodes } = htmlToRicos(
      '<blockquote><p>Frase citada.</p></blockquote><ul><li>Um</li><li>Dois</li></ul><ol><li>Primeiro</li></ol>',
    );
    expect(nodes[0]!.type).toBe('BLOCKQUOTE');
    expect(nodes[0]!.nodes![0]!.type).toBe('PARAGRAPH');
    expect(nodes[2]!.type).toBe('BULLETED_LIST');
    expect(nodes[2]!.nodes![0]!.type).toBe('LIST_ITEM');
    expect(nodes[2]!.nodes![0]!.nodes![0]!.type).toBe('PARAGRAPH');
    expect(nodes[4]!.type).toBe('ORDERED_LIST');
  });

  it('galeria vira GALLERY e imagem sem importação é omitida sem quebrar', () => {
    const images = new Map([
      ['https://a.com/1.jpg', { id: 'm1', width: 800, height: 600 }],
      ['https://a.com/2.jpg', { id: 'm2', width: 800, height: 600 }],
    ]);
    const { nodes } = htmlToRicos(
      '<p>Texto.</p><div data-news-gallery="true"><figure><img src="https://a.com/1.jpg"></figure>' +
        '<figure><img src="https://a.com/2.jpg"></figure><figure><img src="https://a.com/sem-importar.jpg"></figure></div>' +
        '<script>alert(1)</script>',
      images,
    );
    const gallery = nodes.find((node) => node.type === 'GALLERY');
    expect(gallery).toBeTruthy();
    const items = (gallery!.galleryData as { items: unknown[] }).items;
    expect(items).toHaveLength(2);
    expect(JSON.stringify(nodes)).not.toContain('alert');
    expect(JSON.stringify(nodes)).not.toContain('sem-importar');
  });
});
