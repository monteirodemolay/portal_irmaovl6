import { describe, expect, it } from 'vitest';
import { isWixNewsItem, normalizeWixPostUrl, parseWixBlogFeed } from './wix-blog-feed';

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title><![CDATA[ Loja Maçônica Verdadeira Luz nº 06 ]]></title>
<item>
<title><![CDATA[ Verdadeira Luz nº 06 entra em recesso ]]></title>
<link>https://www.vl6.com.br/post/verdadeira-luz-n%C2%BA-06-entra-em-recesso</link>
<category><![CDATA[ Notícias ]]></category>
<pubDate>Tue, 15 Dec 2026 11:49:26 GMT</pubDate>
</item>
<item>
<title><![CDATA[ Palavra do Venerável - 14/12/2026 ]]></title>
<link>https://www.vl6.com.br/post/palavra-do-vener%C3%A1vel-14-12-2026</link>
<category><![CDATA[ Palavra do Venerável ]]></category>
<pubDate>Mon, 14 Dec 2026 10:19:35 GMT</pubDate>
</item>
<item>
<title><![CDATA[ Palavra do Venerável - 09/11/2026 ]]></title>
<link>https://www.vl6.com.br/post/palavra-do-vener%C3%A1vel-09-11-2026</link>
<pubDate>Mon, 09 Nov 2026 14:19:51 GMT</pubDate>
</item>
<item><title>Sem link</title></item>
</channel></rss>`;

describe('parseWixBlogFeed', () => {
  it('extrai título, link, categorias e data de cada item válido', () => {
    const items = parseWixBlogFeed(FEED);
    expect(items).toHaveLength(3);
    expect(items[0]).toEqual({
      title: 'Verdadeira Luz nº 06 entra em recesso',
      link: 'https://www.vl6.com.br/post/verdadeira-luz-n%C2%BA-06-entra-em-recesso',
      categories: ['Notícias'],
      publishedAt: new Date('2026-12-15T11:49:26Z'),
    });
    expect(items[2]!.categories).toEqual([]);
  });

  it('mantém só a categoria Notícias, deixando de fora a Palavra do Venerável', () => {
    const news = parseWixBlogFeed(FEED).filter(isWixNewsItem);
    expect(news.map((item) => item.title)).toEqual(['Verdadeira Luz nº 06 entra em recesso']);
  });
});

describe('normalizeWixPostUrl', () => {
  it('trata link codificado do feed e link colado com acento como o mesmo', () => {
    expect(normalizeWixPostUrl('https://www.vl6.com.br/post/confraterniza%C3%A7%C3%A3o-2026')).toBe(
      normalizeWixPostUrl('https://vl6.com.br/post/confraternização-2026/'),
    );
  });

  it('ignora query, fragmento e caixa', () => {
    expect(normalizeWixPostUrl('https://WWW.vl6.com.br/post/Abc?x=1#y')).toBe(
      'vl6.com.br/post/abc',
    );
  });

  it('retorna null para texto que não é URL', () => {
    expect(normalizeWixPostUrl('não é link')).toBeNull();
  });
});
