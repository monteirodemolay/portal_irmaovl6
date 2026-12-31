import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { fetchWixPostBySlug, wixPostSlugFromUrl } from './wix-blog-post';

const text = (value: string, decorations: unknown[] = []) => ({
  type: 'TEXT',
  nodes: [],
  textData: { text: value, decorations },
});

const POST = {
  id: 'post-1',
  title: 'Feliz 2027',
  excerpt: 'Resumo',
  firstPublishedDate: '2026-12-31T18:36:54.425Z',
  media: { wixMedia: { image: { id: 'capa~mv2.webp' } } },
  richContent: {
    nodes: [
      { type: 'IMAGE', imageData: { image: { src: { id: 'capa~mv2.webp' } } } },
      { type: 'PARAGRAPH', nodes: [] },
      {
        type: 'PARAGRAPH',
        nodes: [
          text('Um <ano> '),
          text('novo', [{ type: 'BOLD', fontWeightValue: 700 }]),
          text(' aqui', [{ type: 'LINK', linkData: { link: { url: 'javascript:alert(1)' } } }]),
        ],
      },
      { type: 'HEADING', headingData: { level: 2 }, nodes: [text('Título')] },
      {
        type: 'BULLETED_LIST',
        nodes: [{ type: 'LIST_ITEM', nodes: [{ type: 'PARAGRAPH', nodes: [text('Item')] }] }],
      },
      {
        type: 'GALLERY',
        galleryData: { items: [{ image: { media: { src: { url: 'foto~mv2.jpg' } } } }] },
      },
    ],
  },
};

describe('fetchWixPostBySlug', () => {
  it('lê texto, capa e fotos da matéria pela API do Wix', async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ post: POST })));
    const post = await fetchWixPostBySlug('verdadeira-luz-nº-06', {
      fetchFn: fetchFn as unknown as typeof fetch,
      env: { WIX_API_KEY: 'chave-de-teste' },
    });
    expect(fetchFn).toHaveBeenCalledWith(
      'https://www.wixapis.com/blog/v3/posts/slugs/verdadeira-luz-n%C2%BA-06?fieldsets=RICH_CONTENT',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(post?.contentHtml).toBe(
      '<p>Um &lt;ano&gt; <strong>novo</strong> aqui</p>\n<h2>Título</h2>\n<ul><li>Item</li></ul>',
    );
    expect(post?.coverUrl).toBe('https://static.wixstatic.com/media/capa~mv2.webp');
    expect(post?.imageUrls).toEqual([
      'https://static.wixstatic.com/media/capa~mv2.webp',
      'https://static.wixstatic.com/media/foto~mv2.jpg',
    ]);
  });

  it('devolve null sem chave configurada, para seguir pela página', async () => {
    expect(await fetchWixPostBySlug('x', { env: {} })).toBeNull();
  });
});

describe('wixPostSlugFromUrl', () => {
  it('só reconhece link de matéria', () => {
    expect(wixPostSlugFromUrl('https://www.vl6.com.br/post/n%C2%BA-06')).toBe('nº-06');
    expect(wixPostSlugFromUrl('https://www.vl6.com.br/noticias/x')).toBeNull();
    expect(wixPostSlugFromUrl('nada')).toBeNull();
  });
});
