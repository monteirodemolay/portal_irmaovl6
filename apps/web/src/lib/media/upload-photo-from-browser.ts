'use client';

import { upload } from '@vercel/blob/client';

export interface BrowserPhotoUploadOptions {
  /** Título da publicação: vira o nome da pasta no Wix Media. */
  titulo: string;
  /** Data da publicação (AAAA-MM-DD); vazio usa hoje. */
  data?: string;
  /** Categoria usada quando ainda não há título (ex.: "Notícias"). */
  categoria: string;
  /** Prefixo do caminho no Vercel Blob, usado só se o Wix não estiver configurado. */
  blobPrefix: string;
}

function extensionFor(file: File): string {
  return file.name.split('.').pop()?.toLowerCase() || 'jpg';
}

/**
 * Envia uma foto do navegador direto ao Wix Media, na pasta da publicação
 * (ano > mês > data e título). Se o Portal ainda não tem `WIX_API_KEY`,
 * volta para o Vercel Blob como antes. Devolve a URL pública da foto.
 */
export async function uploadPhotoFromBrowser(
  file: File,
  options: BrowserPhotoUploadOptions,
): Promise<string> {
  const response = await fetch('/api/conteudo/wix-upload-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name || `foto.${extensionFor(file)}`,
      mimeType: file.type,
      sizeBytes: file.size,
      titulo: options.titulo,
      data: options.data ?? '',
      categoria: options.categoria,
    }),
  });

  if (response.status === 503) {
    const result = await upload(`${options.blobPrefix}/${crypto.randomUUID()}.${extensionFor(file)}`, file, {
      access: 'public',
      handleUploadUrl: '/api/conteudo/blob-upload',
      contentType: file.type,
    });
    return result.url;
  }

  const payload = (await response.json().catch(() => ({}))) as {
    uploadUrl?: string;
    error?: string;
  };
  if (!response.ok || !payload.uploadUrl) {
    throw new Error(payload.error || 'não foi possível preparar o envio');
  }

  const target = new URL(payload.uploadUrl);
  target.searchParams.set('filename', file.name || `foto.${extensionFor(file)}`);
  const sent = await fetch(target.toString(), {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });
  const sentPayload = (await sent.json().catch(() => ({}))) as { file?: { url?: string } };
  if (!sent.ok || !sentPayload.file?.url) {
    throw new Error('o Wix não confirmou o envio');
  }
  return sentPayload.file.url;
}
