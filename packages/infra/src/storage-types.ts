import type { MediaAssetProvider, WixMediaDestino } from '@vl6/shared';

export interface UploadFileInput {
  path: string;
  buffer: Buffer;
  contentType: string;
  /**
   * Pasta do Wix Media onde o arquivo deve ficar (regra ano > mês > evento,
   * `buildWixMediaFolderPath`). O Vercel Blob ignora; sem destino o Wix usa
   * a categoria do mês tirada do `path`.
   */
  destino?: WixMediaDestino;
}

export interface UploadFileResult {
  url: string;
  sizeBytes: number;
  /**
   * Identificador estável para `getDownloadUrl`/`delete` e para gravar em
   * `MediaAsset.storageKey`: o próprio `path` no Vercel Blob, `wix:<fileId>`
   * no Wix Media.
   */
  storageKey: string;
  provider: MediaAssetProvider;
}
