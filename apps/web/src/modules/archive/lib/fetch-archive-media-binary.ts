import 'server-only';
import type { ServerContainer } from '@vl6/infra';
import { createMediaStorage } from '@vl6/infra';

/** Até este tamanho o binário é lido inteiro; acima (vídeos), segue em stream. */
const MAX_BUFFERED_BYTES = 20 * 1024 * 1024;

export interface ArchiveMediaBinaryOk {
  ok: true;
  /** Corpo bruto do binário — nunca a URL do Vercel Blob, sempre o `body` já obtido do upstream. */
  webStream: ReadableStream<Uint8Array>;
  mimeType: string;
  originalName: string;
}

export interface ArchiveMediaBinaryError {
  ok: false;
  status: 404 | 502;
}

export type ArchiveMediaBinaryResult = ArchiveMediaBinaryOk | ArchiveMediaBinaryError;

/**
 * Resolve o binário de uma `ArchiveMedia` (ou de sua miniatura de vídeo,
 * `variant: 'poster'`) contra o storage — mesma resolução usada pelo proxy
 * autenticado `/api/archive-media/[archiveMediaId]` (Fase 3), extraída aqui
 * (Fase D) para ser reaproveitada também pela exportação em ZIP/PDF do
 * álbum de evento, sem duplicar a lógica de `getDownloadUrl`/`fetch`. Nunca
 * retorna nem expõe a URL do Vercel Blob — só o stream do binário já obtido
 * no servidor.
 */
export async function fetchArchiveMediaBinary(
  container: ServerContainer,
  tenantId: string,
  archiveMediaId: string,
  variant: 'original' | 'poster' = 'original',
): Promise<ArchiveMediaBinaryResult> {
  const media = await container.repositories.archiveMedia.findById(archiveMediaId);
  if (!media || media.tenantId !== tenantId || media.deletedAt) {
    return { ok: false, status: 404 };
  }

  const mediaAssetId =
    variant === 'poster' ? (media.posterMediaAssetId ?? null) : media.mediaAssetId;
  if (!mediaAssetId) return { ok: false, status: 404 };

  const asset = await container.repositories.mediaAsset.findById(mediaAssetId);
  if (!asset || asset.tenantId !== tenantId || asset.deletedAt) {
    return { ok: false, status: 404 };
  }

  const storage = createMediaStorage();
  let downloadUrl: string;
  try {
    downloadUrl = await storage.getDownloadUrl(asset.storageKey);
  } catch {
    return { ok: false, status: 502 };
  }

  let upstream: Response;
  try {
    upstream = await fetch(downloadUrl, { cache: 'no-store' });
  } catch {
    return { ok: false, status: 502 };
  }
  if (!upstream.ok || !upstream.body) {
    return { ok: false, status: 502 };
  }

  const mimeType = asset.mimeType || 'application/octet-stream';
  const declaredSize = Number(upstream.headers.get('content-length') ?? NaN);
  const small = Number.isFinite(declaredSize)
    ? declaredSize <= MAX_BUFFERED_BYTES
    : mimeType.startsWith('image/');
  if (small) {
    // Foto e documento pequeno são lidos por inteiro no servidor. Repassar o
    // stream do `fetch` direto para `new Response` falhava de vez em quando
    // com "Response body object should not be disturbed or locked" (erro 500
    // em /api/archive-media, visto em produção em 02/01/2027). Com os bytes
    // em memória não há stream do upstream para travar.
    try {
      const bytes = new Uint8Array(await upstream.arrayBuffer());
      return {
        ok: true,
        webStream: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(bytes);
            controller.close();
          },
        }),
        mimeType,
        originalName: asset.originalName,
      };
    } catch {
      return { ok: false, status: 502 };
    }
  }

  return {
    ok: true,
    webStream: upstream.body,
    mimeType,
    originalName: asset.originalName,
  };
}
