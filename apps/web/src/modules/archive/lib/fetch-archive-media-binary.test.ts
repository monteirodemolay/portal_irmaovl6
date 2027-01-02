import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const storage = vi.hoisted(() => ({ getDownloadUrl: vi.fn() }));
vi.mock('@vl6/infra', () => ({ createMediaStorage: () => storage }));

import { fetchArchiveMediaBinary } from './fetch-archive-media-binary';

const container = {
  repositories: {
    archiveMedia: {
      findById: vi.fn().mockResolvedValue({
        tenantId: 't1',
        deletedAt: null,
        mediaAssetId: 'a1',
        posterMediaAssetId: null,
      }),
    },
    mediaAsset: {
      findById: vi.fn().mockResolvedValue({
        tenantId: 't1',
        deletedAt: null,
        storageKey: 'wix:abc',
        mimeType: 'image/jpeg',
        originalName: 'foto.jpg',
      }),
    },
  },
} as never;

afterEach(() => vi.unstubAllGlobals());

async function read(stream: ReadableStream<Uint8Array>): Promise<number[]> {
  return Array.from(new Uint8Array(await new Response(stream).arrayBuffer()));
}

describe('fetchArchiveMediaBinary', () => {
  it('lê foto pequena por inteiro e devolve um stream novo, que a Response aceita', async () => {
    storage.getDownloadUrl.mockResolvedValue('https://exemplo/foto');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-length': '3' } }),
      ),
    );
    const r = await fetchArchiveMediaBinary(container, 't1', 'm1');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.mimeType).toBe('image/jpeg');
    expect(await read(r.webStream)).toEqual([1, 2, 3]);
  });

  it('responde 502, e não lança erro, quando o fetch ao storage falha', async () => {
    storage.getDownloadUrl.mockResolvedValue('https://exemplo/foto');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    expect(await fetchArchiveMediaBinary(container, 't1', 'm1')).toEqual({
      ok: false,
      status: 502,
    });
  });

  it('mantém o stream original quando o arquivo passa de 20 MB', async () => {
    storage.getDownloadUrl.mockResolvedValue('https://exemplo/video');
    const upstream = new Response(new Uint8Array([9]), {
      headers: { 'content-length': String(30 * 1024 * 1024) },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(upstream));
    const r = await fetchArchiveMediaBinary(container, 't1', 'm1');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.webStream).toBe(upstream.body);
  });

  it('responde 404 para mídia de outro tenant', async () => {
    expect(await fetchArchiveMediaBinary(container, 'outro', 'm1')).toEqual({
      ok: false,
      status: 404,
    });
  });
});
