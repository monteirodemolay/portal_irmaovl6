import mapping from './blob-to-wix-map.json';

/**
 * Religa ao Wix Media os arquivos que estavam no Vercel Blob (suspenso desde
 * 15/12/2026). A comparação foi feita byte a byte (SHA-256 do mediaAsset
 * contra o original no Wix) e, nas fotos de ex-Veneráveis, pelo nome do
 * arquivo na pasta Institucional/Ex-Veneráveis. Nada é copiado: só o
 * apontamento do registro muda, para o mesmo arquivo que já está no Wix.
 *
 * É idempotente: só altera mediaAsset que ainda está em `vercel_blob` e foto
 * de Irmão que ainda aponta para o Blob. Roda dentro do cron
 * reconcile-news-archive para não criar um cron a mais.
 */

const BLOB_HOST_MARK = '.public.blob.vercel-storage.com/';

export type BlobToWixMap = {
  mediaAssets: Record<string, string>;
  memberPhotos: Record<string, string>;
};

type DocSnapshot = { exists: boolean; data(): Record<string, unknown> | undefined };
type DocRef = {
  get(): Promise<DocSnapshot>;
  update(data: Record<string, unknown>): Promise<unknown>;
};
export type RelinkFirestore = {
  collection(name: string): { doc(id: string): DocRef };
};

export type RelinkResult = {
  mediaAssets: number;
  memberPhotos: number;
  skipped: number;
  errors: Array<{ id: string; message: string }>;
};

export function wixStaticUrl(fileId: string): string {
  return `https://static.wixstatic.com/media/${fileId}`;
}

export async function relinkBlobFilesToWix(
  db: RelinkFirestore,
  map: BlobToWixMap = mapping as BlobToWixMap,
  now: () => Date = () => new Date(),
): Promise<RelinkResult> {
  const result: RelinkResult = { mediaAssets: 0, memberPhotos: 0, skipped: 0, errors: [] };

  for (const [assetId, fileId] of Object.entries(map.mediaAssets)) {
    try {
      const ref = db.collection('mediaAssets').doc(assetId);
      const snap = await ref.get();
      const data = snap.data();
      if (!snap.exists || data?.provider !== 'vercel_blob') {
        result.skipped++;
        continue;
      }
      await ref.update({
        provider: 'wix_media',
        storageKey: `wix:${fileId}`,
        updatedAt: now(),
      });
      result.mediaAssets++;
    } catch (error) {
      result.errors.push({ id: assetId, message: (error as Error).message });
    }
  }

  for (const [memberId, fileId] of Object.entries(map.memberPhotos)) {
    try {
      const ref = db.collection('members').doc(memberId);
      const snap = await ref.get();
      const fotoUrl = snap.data()?.fotoUrl;
      if (!snap.exists || typeof fotoUrl !== 'string' || !fotoUrl.includes(BLOB_HOST_MARK)) {
        result.skipped++;
        continue;
      }
      await ref.update({ fotoUrl: wixStaticUrl(fileId), updatedAt: now() });
      result.memberPhotos++;
    } catch (error) {
      result.errors.push({ id: memberId, message: (error as Error).message });
    }
  }

  return result;
}
