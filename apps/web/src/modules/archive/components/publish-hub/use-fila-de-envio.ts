import { useEffect, useRef, useState } from 'react';
import type { ArchiveMediaTypeKey } from '@vl6/shared';
import {
  importPostImageAction,
  uploadArchiveMediaAction,
  uploadArchiveMediaPosterAction,
} from '../../actions/publish-hub-actions';
import { captureVideoPosterFrame } from '../../lib/capture-video-poster';
import { optimizeImageUpload } from '../../lib/optimize-image-upload';

export type QueueItemStatus = 'pendente' | 'enviando' | 'concluido' | 'erro';

export interface QueueItem {
  id: string;
  fileName: string;
  fileSize: number;
  file: File | null;
  /** Preenchido pra itens vindos de "Importar de URL" — mutuamente exclusivo com `file`. */
  sourceUrl: string | null;
  status: QueueItemStatus;
  mediaType: ArchiveMediaTypeKey | null;
  archiveMediaId: string | null;
  duplicateWarning: boolean;
  error: string | null;
  /** Preenchido quando a imagem foi redimensionada/recomprimida no browser antes do envio. */
  optimizedFrom: number | null;
  /** Escolhido no momento do envio — "só visualizável no site" (padrão) ou "pode ser baixado". */
  allowDownload: boolean;
}

const CONCURRENCY_LIMIT = 3;

/**
 * Fila de envio de fotos, vídeos, áudios e documentos. Cada arquivo é um
 * envio independente: se um falhar, os outros continuam. O primeiro cria o
 * item do Acervo quando ainda não há nenhum, por isso roda sozinho antes dos
 * demais, para nunca criar mais de um item para o mesmo lote.
 */
export function useFilaDeEnvio({
  eventId,
  archiveItemId,
  allowDownload,
  onItemCriado,
  onTerminou,
}: {
  eventId: string;
  archiveItemId: string | null;
  /** Vale para os arquivos escolhidos a partir de agora. */
  allowDownload: boolean;
  onItemCriado: (archiveItemId: string) => void;
  onTerminou: () => void;
}) {
  const archiveItemIdRef = useRef<string | null>(archiveItemId);
  const [items, setItems] = useState<QueueItem[]>([]);

  useEffect(() => {
    archiveItemIdRef.current = archiveItemId;
  }, [archiveItemId]);

  function updateItem(id: string, patch: Partial<QueueItem>) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  async function uploadOne(item: QueueItem) {
    if (!item.file) return;
    updateItem(item.id, { status: 'enviando', error: null });
    try {
      let fileToUpload = item.file;

      // Compressão/otimização de imagem (Fase B "Publicação avançada") —
      // só imagens, e só quando o arquivo original justifica (dimensão ou
      // tamanho acima do limite). Falha aqui nunca impede o upload: o
      // arquivo original segue em frente.
      if (item.file.type.startsWith('image/')) {
        const optimized = await optimizeImageUpload(item.file);
        if (optimized.optimized) {
          fileToUpload = optimized.file;
          updateItem(item.id, {
            fileSize: optimized.optimizedSize,
            optimizedFrom: optimized.originalSize,
          });
        }
      }

      const formData = new FormData();
      formData.set('file', fileToUpload);
      formData.set('eventId', eventId);
      formData.set('allowDownload', String(item.allowDownload));
      if (archiveItemIdRef.current) {
        formData.set('archiveItemId', archiveItemIdRef.current);
      }
      const result = await uploadArchiveMediaAction(formData);
      if (result.ok && result.archiveItemId) {
        if (!archiveItemIdRef.current) {
          archiveItemIdRef.current = result.archiveItemId;
          onItemCriado(result.archiveItemId);
        }
        updateItem(item.id, {
          status: 'concluido',
          mediaType: result.mediaType,
          archiveMediaId: result.archiveMediaId,
          duplicateWarning: result.duplicateWarning,
        });

        // Miniatura automática de vídeo (Fase B) — captura e envio SEMPRE
        // depois do vídeo principal já estar salvo; qualquer falha aqui é
        // silenciosa e nunca reflete no status do item (já concluído).
        if (result.mediaType === 'video' && result.archiveMediaId) {
          void generateAndUploadPoster(item.file, result.archiveMediaId);
        }
      } else {
        updateItem(item.id, { status: 'erro', error: result.error ?? 'Falha no envio.' });
      }
    } catch {
      updateItem(item.id, { status: 'erro', error: 'Falha inesperada no envio.' });
    }
  }

  async function importOne(item: QueueItem) {
    if (!item.sourceUrl) return;
    updateItem(item.id, { status: 'enviando', error: null });
    try {
      const result = await importPostImageAction(
        eventId,
        archiveItemIdRef.current,
        item.sourceUrl,
        item.allowDownload,
      );
      if (result.ok && result.archiveItemId) {
        if (!archiveItemIdRef.current) {
          archiveItemIdRef.current = result.archiveItemId;
          onItemCriado(result.archiveItemId);
        }
        updateItem(item.id, {
          status: 'concluido',
          mediaType: result.mediaType,
          archiveMediaId: result.archiveMediaId,
          duplicateWarning: result.duplicateWarning,
          fileName: result.originalName ?? item.fileName,
        });
      } else {
        updateItem(item.id, { status: 'erro', error: result.error ?? 'Falha na importação.' });
      }
    } catch {
      updateItem(item.id, { status: 'erro', error: 'Falha inesperada na importação.' });
    }
  }

  async function processOne(item: QueueItem) {
    if (item.sourceUrl) return importOne(item);
    return uploadOne(item);
  }

  async function generateAndUploadPoster(videoFile: File, archiveMediaId: string) {
    try {
      const posterBlob = await captureVideoPosterFrame(videoFile);
      if (!posterBlob) return;
      const posterFormData = new FormData();
      posterFormData.set('file', new File([posterBlob], 'miniatura.jpg', { type: 'image/jpeg' }));
      posterFormData.set('archiveMediaId', archiveMediaId);
      await uploadArchiveMediaPosterAction(posterFormData);
    } catch {
      // Tolerado em silêncio — o vídeo principal já foi salvo com sucesso.
    }
  }

  async function runQueue(newItems: QueueItem[]) {
    const pending = [...newItems];

    // O primeiro arquivo do lote cria o ArchiveItem — roda sozinho antes do
    // resto entrar no pool, para nunca criar mais de um item por lote.
    if (!archiveItemIdRef.current && pending.length > 0) {
      const first = pending.shift()!;
      await processOne(first);
    }

    let cursor = 0;
    async function worker() {
      while (cursor < pending.length) {
        const current = pending[cursor]!;
        cursor += 1;
        await processOne(current);
      }
    }
    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY_LIMIT, pending.length) }, () => worker()),
    );
    onTerminou();
  }

  function handleFilesSelected(files: File[]) {
    const newItems: QueueItem[] = files.map((file) => ({
      id: crypto.randomUUID(),
      fileName: file.name,
      fileSize: file.size,
      file,
      sourceUrl: null,
      status: 'pendente',
      mediaType: null,
      archiveMediaId: null,
      duplicateWarning: false,
      error: null,
      optimizedFrom: null,
      allowDownload,
    }));
    setItems((prev) => [...prev, ...newItems]);
    void runQueue(newItems);
  }

  function handleUrlsSelected(urls: string[]) {
    const newItems: QueueItem[] = urls.map((url) => ({
      id: crypto.randomUUID(),
      fileName: url.split('/').pop() || 'imagem.jpg',
      fileSize: 0,
      file: null,
      sourceUrl: url,
      status: 'pendente',
      mediaType: null,
      archiveMediaId: null,
      duplicateWarning: false,
      error: null,
      optimizedFrom: null,
      allowDownload,
    }));
    setItems((prev) => [...prev, ...newItems]);
    void runQueue(newItems);
  }

  function handleRetry(item: QueueItem) {
    void processOne(item).then(onTerminou);
  }

  return {
    items,
    enviando: items.some((item) => item.status === 'enviando' || item.status === 'pendente'),
    handleFilesSelected,
    handleUrlsSelected,
    handleRetry,
  };
}
