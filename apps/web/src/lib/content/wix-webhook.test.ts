import { describe, expect, it } from 'vitest';
import { findWixPostId, findWixPostUrl, isValidWixWebhookToken } from './wix-webhook';

describe('isValidWixWebhookToken', () => {
  it('aceita só o segredo exato', () => {
    expect(isValidWixWebhookToken('abc123', 'abc123')).toBe(true);
    expect(isValidWixWebhookToken('abc124', 'abc123')).toBe(false);
    expect(isValidWixWebhookToken('abc', 'abc123')).toBe(false);
    expect(isValidWixWebhookToken(null, 'abc123')).toBe(false);
    expect(isValidWixWebhookToken('abc123', undefined)).toBe(false);
  });
});

describe('findWixPostUrl', () => {
  it('encontra o link do post em qualquer nível do corpo enviado pelo Wix', () => {
    expect(
      findWixPostUrl({
        data: { post: { title: 'X', url: 'https://www.vl6.com.br/post/minha-noticia' } },
      }),
    ).toBe('https://www.vl6.com.br/post/minha-noticia');
    expect(findWixPostUrl({ postUrl: ' https://vl6.com.br/post/a ' })).toBe(
      'https://vl6.com.br/post/a',
    );
  });

  it('ignora links que não são posts do vl6.com.br', () => {
    expect(findWixPostUrl({ url: 'https://www.vl6.com.br/blog' })).toBeNull();
    expect(findWixPostUrl({ url: 'https://exemplo.com/post/a' })).toBeNull();
    expect(findWixPostUrl(null)).toBeNull();
  });
});

describe('findWixPostId', () => {
  it('lê o id do post dentro de data ou no topo', () => {
    const id = 'db9bb218-3723-4924-9e00-d971643a8c58';
    expect(findWixPostId({ data: { id, title: 'x' } })).toBe(id);
    expect(findWixPostId({ id })).toBe(id);
  });

  it('ignora corpo sem id válido', () => {
    expect(findWixPostId(null)).toBeNull();
    expect(findWixPostId({ data: { id: 'não é id' } })).toBeNull();
  });
});
