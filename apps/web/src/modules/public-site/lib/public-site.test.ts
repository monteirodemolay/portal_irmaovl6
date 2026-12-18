import { describe, expect, it, vi } from 'vitest';
import { blocosParaTexto, textoParaBlocos } from './blocos-texto';
import { instagramEmbedDe, ricosToHtml, stripLeadDuplicates, wixMediaUrl } from './ricos-to-html';
import { calcularProximaSessao, parseSecao, SITE_PADRAO, SECAO_SCHEMAS, SECAO_CHAVES } from './site-content';
import { gravarSecao, lerMateria, listarMaterias } from './wix-site-api';

const config = {
  apiKey: 'k',
  siteId: 's',
  authorMemberId: 'a',
  categoryIds: { Notícias: 'cat-news', 'Palavra do Venerável': 'cat-palavra' },
  mediaFolderId: null,
};

describe('ricosToHtml', () => {
  it('converte parágrafo, negrito, título e galeria com id solto', () => {
    const html = ricosToHtml({
      nodes: [
        { type: 'PARAGRAPH', nodes: [] },
        {
          type: 'PARAGRAPH',
          paragraphData: { textStyle: { textAlignment: 'CENTER' } },
          nodes: [
            { type: 'TEXT', textData: { text: 'Loja <VL6>', decorations: [{ type: 'BOLD', fontWeightValue: 700 }] } },
          ],
        },
        { type: 'HEADING', headingData: { level: 2 }, nodes: [{ type: 'TEXT', textData: { text: 'Seção' } }] },
        { type: 'GALLERY', galleryData: { items: [{ image: { media: { src: { url: 'fda302_x~mv2.jpg' } } } }] } },
      ],
    });
    expect(html).toBe(
      '<p class="txt-center"><strong>Loja &lt;VL6&gt;</strong></p><h2>Seção</h2><div class="galeria"><img src="https://static.wixstatic.com/media/fda302_x~mv2.jpg" alt="" loading="lazy"></div>',
    );
  });

  it('não deixa sair link javascript nem http de imagem', () => {
    const html = ricosToHtml({
      nodes: [
        {
          type: 'PARAGRAPH',
          nodes: [{ type: 'TEXT', textData: { text: 'x', decorations: [{ type: 'LINK', linkData: { link: { url: 'javascript:alert(1)' } } }] } }],
        },
      ],
    });
    expect(html).toBe('<p>x</p>');
    expect(wixMediaUrl('http://evil/x.png')).toBeNull();
    expect(wixMediaUrl('wix:image://v1/abc~mv2.png/foto.png#originWidth=1')).toBe('https://static.wixstatic.com/media/abc~mv2.png');
  });

  it('tira a capa e o lead repetidos do começo', () => {
    const html = '<figure><img src="https://static.wixstatic.com/media/abc.jpg" alt=""></figure><p><em>Resumo</em></p><p>Corpo</p>';
    expect(stripLeadDuplicates(html, 'https://static.wixstatic.com/media/abc.jpg', 'Resumo')).toBe('<p>Corpo</p>');
  });

  it('acha o Reels citado no texto', () => {
    expect(
      instagramEmbedDe({
        nodes: [{ type: 'PARAGRAPH', nodes: [{ type: 'TEXT', textData: { text: 'Veja: https://www.instagram.com/reel/DAbc123xyz/?igsh=1' } }] }],
      }),
    ).toBe('https://www.instagram.com/reel/DAbc123xyz/embed');
    expect(instagramEmbedDe({ nodes: [] })).toBeNull();
  });
});

describe('próxima sessão', () => {
  const sessao = { diaSemana: 1, hora: '20:00', recessoAte: '' };
  it('é a próxima segunda', () => {
    // Quarta, 16/12/2026, 11h em Brasília.
    const r = calcularProximaSessao(sessao, new Date('2026-12-16T14:00:00Z'));
    expect(r).toMatchObject({ data: '2026-12-21', dias: 5, rotulo: 'Segunda, 21 de dezembro' });
  });
  it('é hoje antes das 20h e a próxima semana depois', () => {
    expect(calcularProximaSessao(sessao, new Date('2026-12-21T21:00:00Z')).dias).toBe(0);
    expect(calcularProximaSessao(sessao, new Date('2026-12-21T23:30:00Z')).data).toBe('2026-12-28');
  });
  it('pula o recesso', () => {
    const r = calcularProximaSessao({ ...sessao, recessoAte: '2027-01-24' }, new Date('2026-12-16T14:00:00Z'));
    expect(r).toMatchObject({ data: '2027-01-25', dias: 40, rotulo: 'Segunda, 25 de janeiro' });
  });
});

describe('conteúdo do site', () => {
  it('o conteúdo de partida passa na própria validação', () => {
    for (const chave of SECAO_CHAVES) {
      expect(SECAO_SCHEMAS[chave].safeParse(SITE_PADRAO[chave]).success, chave).toBe(true);
    }
  });
  it('seção inválida volta para o padrão', () => {
    expect(parseSecao('contato', { email: 'não é e-mail' })).toEqual(SITE_PADRAO.contato);
  });
  it('recusa link javascript', () => {
    const r = SECAO_SCHEMAS.contato.safeParse({ ...SITE_PADRAO.contato, instagram: 'javascript:alert(1)' });
    expect(r.success).toBe(false);
  });
  it('texto longo vai e volta da caixa de texto', () => {
    const blocos = SITE_PADRAO['a-maconaria'].blocos;
    expect(textoParaBlocos(blocosParaTexto(blocos))).toEqual(blocos);
  });
});

function resposta(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('Wix', () => {
  it('lista notícias da categoria com capa e editoria', async () => {
    const fetchFn = vi.fn(async () =>
      resposta({
        posts: [
          { id: '1', slug: 'a', title: 'A', excerpt: 'r', firstPublishedDate: '2026-12-15T10:00:00Z', categoryIds: ['cat-news'], media: { wixMedia: { image: { url: 'https://static.wixstatic.com/media/a.jpg' } } } },
          { id: '2', slug: 'palavra-do-venerável-1', title: 'P', categoryIds: ['cat-palavra'] },
        ],
        pagingMetadata: { total: 26 },
      }),
    );
    const r = await listarMaterias(config, fetchFn as unknown as typeof fetch, 'Notícias', { limit: 2, offset: 0 });
    expect(r.total).toBe(26);
    expect(r.itens[0]).toMatchObject({ slug: 'a', capaUrl: 'https://static.wixstatic.com/media/a.jpg', editoria: 'Notícias' });
    expect(r.itens[1]!.editoria).toBe('Palavra do Venerável');
    const body = JSON.parse((fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.query.filter).toEqual({ categoryIds: { $hasSome: ['cat-news'] } });
  });

  it('matéria inexistente devolve null', async () => {
    const fetchFn = vi.fn(async () => resposta({ message: 'not found' }, 404));
    expect(await lerMateria(config, fetchFn as unknown as typeof fetch, 'x')).toBeNull();
  });

  it('grava seção nova com POST e existente com PUT', async () => {
    const chamadas: [string, string][] = [];
    let existe = false;
    const fetchFn = vi.fn(async (url: string, init: RequestInit) => {
      chamadas.push([init.method as string, url]);
      if (url.endsWith('/items/query')) {
        return resposta({ dataItems: existe ? [{ id: 'item-1', data: { chave: 'contato', conteudo: {} } }] : [] });
      }
      return resposta({});
    });
    await gravarSecao(config, fetchFn as unknown as typeof fetch, 'contato', 'Contato', SITE_PADRAO.contato, 'x@y');
    existe = true;
    await gravarSecao(config, fetchFn as unknown as typeof fetch, 'contato', 'Contato', SITE_PADRAO.contato, 'x@y');
    expect(chamadas.map(([m, u]) => `${m} ${u.replace('https://www.wixapis.com', '')}`)).toEqual([
      'POST /wix-data/v2/items/query',
      'POST /wix-data/v2/items',
      'POST /wix-data/v2/items/query',
      'PUT /wix-data/v2/items/item-1',
    ]);
  });
});
