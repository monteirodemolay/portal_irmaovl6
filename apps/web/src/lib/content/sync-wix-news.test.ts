import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const mocks = vi.hoisted(() => ({ importNews: vi.fn(), publish: vi.fn() }));
vi.mock('./import-news-from-url', () => ({ importNewsFromUrl: mocks.importNews }));
vi.mock('./scrape-news-metadata', () => ({ scrapeNewsMetadata: vi.fn() }));

import { fetchWixRecentNews, syncWixNews } from './sync-wix-news';

const FEED = `<rss><channel>
<item><title>Notícia nova</title><link>https://www.vl6.com.br/post/noticia-nova-%C3%A7</link>
<category>Notícias</category><pubDate>Tue, 15 Dec 2026 11:00:00 GMT</pubDate></item>
<item><title>Notícia já importada</title><link>https://www.vl6.com.br/post/ja-importada-%C3%A7</link>
<category>Notícias</category><pubDate>Mon, 14 Dec 2026 11:00:00 GMT</pubDate></item>
<item><title>Notícia excluída no Portal</title><link>https://www.vl6.com.br/post/excluida</link>
<category>Notícias</category><pubDate>Sun, 13 Dec 2026 11:00:00 GMT</pubDate></item>
<item><title>Palavra do Venerável - 14/12/2026</title><link>https://www.vl6.com.br/post/palavra</link>
<category>Palavra do Venerável</category></item>
<item><title>Nasceu no Portal</title><link>https://www.vl6.com.br/post/nasceu-no-portal</link>
<category>Notícias</category><pubDate>Wed, 16 Dec 2026 11:00:00 GMT</pubDate></item>
</channel></rss>`;

function newsWithSource(url: string) {
  return {
    conteudoHtml: `<p>texto</p>\n<p><em>Fonte original: <a href="${url}" target="_blank">${url}</a>.</em></p>`,
  };
}

const container = {
  useCases: { publishNews: { execute: mocks.publish } },
  repositories: {
    news: {
      listAll: vi.fn(async () => ({
        items: [
          newsWithSource('https://www.vl6.com.br/post/ja-importada-ç'),
          { conteudoHtml: '<p>manual</p>' },
          {
            conteudoHtml: '<p>nasceu no Portal e saiu no Wix</p>',
            wixPostId: 'post-123',
            wixPostUrl: 'https://www.vl6.com.br/post/nasceu-no-portal',
          },
        ],
        nextCursor: null,
      })),
      listConcluded: vi.fn(async () => ({
        items: [newsWithSource('https://www.vl6.com.br/post/excluida')],
        nextCursor: null,
      })),
    },
  },
} as never;

const authContext = {
  uid: 'system:test',
  tenantId: 't1',
  roleId: 'system',
  permissions: [],
} as never;

describe('syncWixNews', () => {
  beforeEach(() => {
    mocks.importNews.mockReset();
    mocks.publish.mockReset();
    mocks.publish.mockResolvedValue({ ok: true, value: {} });
    mocks.importNews.mockResolvedValue({
      ok: true,
      url: 'x',
      titulo: 'Notícia nova',
      newsId: 'n1',
      error: null,
    });
  });

  it('importa só as notícias do site que ainda não existem no Portal, nem como excluídas', async () => {
    const report = await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      fetchPalavras: async () => null,
    });

    // Notícia nova + Palavra do feed, cada uma na sua editoria.
    expect(mocks.importNews).toHaveBeenCalledTimes(2);
    expect(mocks.importNews).toHaveBeenCalledWith(
      container,
      authContext,
      'https://www.vl6.com.br/post/noticia-nova-ç',
      { categoria: 'Notícias VL6' },
    );
    expect(mocks.importNews).toHaveBeenCalledWith(
      container,
      authContext,
      'https://www.vl6.com.br/post/palavra',
      { categoria: 'Palavra do Venerável' },
    );
    expect(report.feedItems).toBe(5);
    expect(report.newsItems).toBe(4);
    expect(report.palavraItems).toBe(1);
    expect(report.palavraImported).toBe(1);
    expect(report.alreadyInPortal).toBe(3);
    expect(report.imported).toHaveLength(2);
    expect(report.errors).toEqual([]);
  });

  it('publica a notícia importada pela regra do botão Publicar', async () => {
    await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      fetchPalavras: async () => null,
    });
    expect(mocks.publish).toHaveBeenCalledWith(authContext, 'n1', true);
  });

  it('mantém como rascunho e registra o erro quando a publicação falha', async () => {
    mocks.publish.mockResolvedValueOnce({ ok: false, error: { message: 'Sem permissão' } });
    const report = await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      fetchPalavras: async () => null,
    });
    expect(report.imported[0]!.publicado).toBe(false);
    expect(report.errors[0]!.message).toContain('não foi publicada');
  });

  it('importa primeiro a matéria avisada pelo Wix, sem contá-la de novo pelo feed', async () => {
    const report = await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      waitBeforeWebhookImport: async () => {},
      fetchPalavras: async () => null,
      postUrl: 'https://www.vl6.com.br/post/noticia-nova-%C3%A7',
    });
    expect(mocks.importNews).toHaveBeenCalledTimes(2);
    expect(report.imported).toHaveLength(2);
    expect(report.alreadyInPortal).toBe(3);
  });

  it('aviso de matéria que o feed já lista segue a categoria do feed, sem duplicar', async () => {
    const report = await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      waitBeforeWebhookImport: async () => {},
      fetchPalavras: async () => null,
      postUrl: 'https://www.vl6.com.br/post/palavra',
    });
    expect(mocks.importNews).toHaveBeenCalledTimes(2);
    expect(mocks.importNews).toHaveBeenCalledWith(
      container,
      authContext,
      'https://www.vl6.com.br/post/palavra',
      { categoria: 'Palavra do Venerável' },
    );
    expect(report.imported).toHaveLength(2);
  });

  it('importa na hora a matéria avisada que o feed ainda não lista', async () => {
    const report = await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      waitBeforeWebhookImport: async () => {},
      fetchPalavras: async () => null,
      postUrl: 'https://www.vl6.com.br/post/recem-publicada',
    });
    expect(mocks.importNews).toHaveBeenCalledWith(
      container,
      authContext,
      'https://www.vl6.com.br/post/recem-publicada',
      { categoria: 'Notícias VL6' },
    );
    expect(mocks.importNews).toHaveBeenCalledTimes(3);
    expect(report.imported).toHaveLength(3);
  });

  it('não duplica matéria avisada que o Portal acabou de publicar no Wix', async () => {
    const listAll = (
      container as unknown as { repositories: { news: { listAll: ReturnType<typeof vi.fn> } } }
    ).repositories.news.listAll;
    const original = listAll.getMockImplementation();
    listAll.mockImplementationOnce(original!).mockImplementationOnce(async () => ({
      items: [
        {
          conteudoHtml: '<p>nasceu no Portal</p>',
          wixPostId: 'abcdef12-3456-7890-abcd-ef1234567890',
        },
      ],
      nextCursor: null,
    }));
    const report = await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      waitBeforeWebhookImport: async () => {},
      fetchPalavras: async () => null,
      postUrl: 'https://www.vl6.com.br/post/recem-publicada-pelo-portal',
      postId: 'abcdef12-3456-7890-abcd-ef1234567890',
    });
    expect(mocks.importNews).not.toHaveBeenCalledWith(
      container,
      authContext,
      'https://www.vl6.com.br/post/recem-publicada-pelo-portal',
    );
    expect(report.alreadyInPortal).toBe(4);
  });

  it('importa na categoria própria a Palavra do Venerável avisada antes de entrar no feed', async () => {
    await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      waitBeforeWebhookImport: async () => {},
      fetchPalavras: async () => null,
      postUrl: 'https://www.vl6.com.br/post/palavra-do-ven%C3%A9r%C3%A1vel-21-12-2026',
    });
    expect(mocks.importNews).toHaveBeenCalledWith(
      container,
      authContext,
      'https://www.vl6.com.br/post/palavra-do-venérável-21-12-2026',
      { categoria: 'Palavra do Venerável' },
    );
  });

  it('recusa link avisado que não é matéria do vl6.com.br', async () => {
    const report = await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      waitBeforeWebhookImport: async () => {},
      fetchPalavras: async () => null,
      postUrl: 'https://exemplo.com/post/x',
    });
    expect(report.errors[0]!.message).toBe('Link inválido.');
    expect(mocks.importNews).toHaveBeenCalledTimes(2);
  });

  it('registra a falha de importação sem interromper as demais', async () => {
    mocks.importNews.mockResolvedValueOnce({
      ok: false,
      url: 'x',
      titulo: null,
      newsId: null,
      error: 'Página indisponível',
    });
    const report = await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      fetchPalavras: async () => null,
    });
    expect(report.imported).toHaveLength(1);
    expect(report.errors).toEqual([
      {
        url: 'https://www.vl6.com.br/post/palavra',
        titulo: 'Palavra do Venerável - 14/12/2026',
        message: 'Página indisponível',
      },
    ]);
  });

  it('traz Palavras antigas fora do RSS pela lista completa, sem duplicar', async () => {
    const report = await syncWixNews(container, authContext, {
      fetchFeed: async () => FEED,
      fetchPalavras: async () => [
        {
          id: 'wix-palavra-recente',
          title: 'Palavra do Venerável - 14/12/2026',
          slug: 'palavra',
          firstPublishedDate: '2026-12-14T10:19:35Z',
        },
        {
          id: 'wix-palavra-antiga',
          title: 'Palavra do Venerável - 03/08/2026',
          slug: 'palavra-do-venerável-mestre',
          firstPublishedDate: '2026-08-03T10:39:11Z',
        },
      ],
    });
    expect(report.palavraItems).toBe(2);
    expect(report.palavraImported).toBe(2);
    expect(mocks.importNews).toHaveBeenCalledWith(
      container,
      authContext,
      'https://www.vl6.com.br/post/palavra-do-venerável-mestre',
      { categoria: 'Palavra do Venerável' },
    );
  });
});

describe('fetchWixRecentNews', () => {
  it('lista pela API só as 20 matérias mais recentes, com o ID do Wix', async () => {
    const posts = Array.from({ length: 25 }, (_, index) => ({
      id: `id-${index}`,
      title: `Notícia ${index}`,
      slug: `notícia-${index}`,
      firstPublishedDate: '2026-12-31T18:36:54Z',
    }));
    const items = await fetchWixRecentNews(async () => posts);
    expect(items).toHaveLength(20);
    expect(items[0]!.wixPostId).toBe('id-5');
    expect(items.at(-1)).toMatchObject({
      link: 'https://www.vl6.com.br/post/notícia-24',
      categories: ['Notícias'],
      wixPostId: 'id-24',
    });
  });
});
