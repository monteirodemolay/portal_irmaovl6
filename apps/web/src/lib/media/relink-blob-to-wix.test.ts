import { describe, expect, it } from 'vitest';
import mapping from './blob-to-wix-map.json';
import { relinkBlobFilesToWix, wixStaticUrl, type RelinkFirestore } from './relink-blob-to-wix';

function fakeDb(seed: Record<string, Record<string, Record<string, unknown>>>) {
  const updates: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];
  const db: RelinkFirestore = {
    collection: (col) => ({
      doc: (id) => ({
        get: async () => ({ exists: Boolean(seed[col]?.[id]), data: () => seed[col]?.[id] }),
        update: async (data) => {
          updates.push({ col, id, data });
          seed[col]![id] = { ...seed[col]![id], ...data };
        },
      }),
    }),
  };
  return { db, updates };
}

const BLOB = 'https://abc.public.blob.vercel-storage.com/tenants/t/historico-nominata/x.png';
const now = () => new Date('2026-12-16T12:00:00Z');

describe('relinkBlobFilesToWix', () => {
  it('religa só o que ainda está no Blob e é idempotente', async () => {
    const map = {
      mediaAssets: { a1: 'fda302_a~mv2.jpg', a2: 'fda302_b~mv2.jpg', a3: 'fda302_c~mv2.jpg' },
      memberPhotos: { m1: 'fda302_m~mv2.png', m2: 'fda302_n~mv2.png' },
    };
    const { db, updates } = fakeDb({
      mediaAssets: {
        a1: { provider: 'vercel_blob', storageKey: 'tenants/t/a1.jpg' },
        a2: { provider: 'wix_media', storageKey: 'wix:fda302_b~mv2.jpg' },
      },
      members: { m1: { fotoUrl: BLOB }, m2: { fotoUrl: 'https://static.wixstatic.com/media/outra.png' } },
    });

    const first = await relinkBlobFilesToWix(db, map, now);
    expect(first).toEqual({ mediaAssets: 1, memberPhotos: 1, skipped: 3, errors: [] });
    expect(updates).toEqual([
      { col: 'mediaAssets', id: 'a1', data: { provider: 'wix_media', storageKey: 'wix:fda302_a~mv2.jpg', updatedAt: now() } },
      { col: 'members', id: 'm1', data: { fotoUrl: wixStaticUrl('fda302_m~mv2.png'), updatedAt: now() } },
    ]);

    const second = await relinkBlobFilesToWix(db, map, now);
    expect(second.mediaAssets + second.memberPhotos).toBe(0);
  });

  it('mapa conferido tem 246 arquivos do Acervo e 49 fotos de ex-Veneráveis', () => {
    expect(Object.keys(mapping.mediaAssets)).toHaveLength(246);
    expect(Object.keys(mapping.memberPhotos)).toHaveLength(49);
    for (const id of [...Object.values(mapping.mediaAssets), ...Object.values(mapping.memberPhotos)]) {
      expect(id).toMatch(/^fda302_[0-9a-f]{32,}(~mv2)?\.[a-z0-9]+$/);
    }
  });
});
