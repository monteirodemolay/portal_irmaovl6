import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@sentry/nextjs', () => ({ captureMessage: vi.fn() }));

import { extractSrcsetCandidates, filterReachablePhotos } from './scrape-news-metadata';

describe('extractSrcsetCandidates', () => {
  it('não quebra as URLs do Wix que têm vírgula no meio', () => {
    const attributes =
      'srcset="https://static.wixstatic.com/media/a~mv2.jpg/v1/fill/w_147,h_98,al_c,q_80,enc_auto/a~mv2.jpg 1x, https://static.wixstatic.com/media/a~mv2.jpg/v1/fill/w_294,h_196,al_c,q_80,enc_auto/a~mv2.jpg 2x"';
    expect(extractSrcsetCandidates(attributes)).toEqual([
      'https://static.wixstatic.com/media/a~mv2.jpg/v1/fill/w_147,h_98,al_c,q_80,enc_auto/a~mv2.jpg',
      'https://static.wixstatic.com/media/a~mv2.jpg/v1/fill/w_294,h_196,al_c,q_80,enc_auto/a~mv2.jpg',
    ]);
  });

  it('aceita descritores de largura e srcset sem descritor', () => {
    expect(extractSrcsetCandidates('srcset="/a.jpg 320w, /b.jpg 640w"')).toEqual([
      '/a.jpg',
      '/b.jpg',
    ]);
    expect(extractSrcsetCandidates('srcset="/a.jpg, /b.jpg"')).toEqual(['/a.jpg', '/b.jpg']);
    expect(extractSrcsetCandidates('alt="x"')).toEqual([]);
  });
});

describe('filterReachablePhotos', () => {
  it('mantém a ordem e descarta o que não abre como foto', async () => {
    const ok = new Set([
      'https://static.wixstatic.com/media/a.jpg',
      'https://static.wixstatic.com/media/c.jpg',
    ]);
    const result = await filterReachablePhotos(
      [
        'https://static.wixstatic.com/media/a.jpg',
        'https://www.vl6.com.br/post/enc_auto/b.jpg',
        'https://static.wixstatic.com/media/c.jpg',
      ],
      async (url) => ok.has(url),
    );
    expect(result).toEqual([
      'https://static.wixstatic.com/media/a.jpg',
      'https://static.wixstatic.com/media/c.jpg',
    ]);
  });
});
