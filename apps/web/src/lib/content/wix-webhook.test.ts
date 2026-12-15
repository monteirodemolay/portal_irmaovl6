import { describe, expect, it } from 'vitest';
import { findWixPostUrl, isValidWixWebhookToken } from './wix-webhook';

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
