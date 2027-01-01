import { buildWixMediaFolderPath, type WixMediaDestino } from '@vl6/shared';
import type { UploadFileInput, UploadFileResult } from '../storage-types';
import { VercelBlobStorageAdapter } from '../vercel/blob-storage-adapter';

/**
 * Armazenamento de fotos e arquivos no Wix Media (Gerenciador de Mídia do
 * site www.vl6.com.br), em pastas organizadas por ano, mês e evento
 * (docs/architecture/27-fotos-no-wix-media.md).
 *
 * Substitui o Vercel Blob nos envios novos: o Blob do plano Hobby foi
 * suspenso por excesso de uso em 15/12/2026, e o Wix já guarda a maior parte
 * das fotos da Loja. Arquivos antigos continuam no Blob: `getDownloadUrl` e
 * `delete` reconhecem os dois formatos de chave (`wix:<fileId>` ou o caminho
 * do Blob).
 */

const WIX_API_BASE = 'https://www.wixapis.com';
const WIX_DEFAULT_SITE_ID = '5ffa01ac-42b4-48e6-aacc-31adb6fe3dac';
const WIX_MEDIA_ROOT = 'media-root';
const REQUEST_TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 120_000;
export const WIX_STORAGE_KEY_PREFIX = 'wix:';

type FetchFn = typeof fetch;

export interface WixMediaConfig {
  apiKey: string;
  siteId: string;
}

export function readWixMediaConfig(
  env: Record<string, string | undefined> = process.env,
): WixMediaConfig | null {
  const apiKey = env.WIX_API_KEY?.trim();
  if (!apiKey) return null;
  return { apiKey, siteId: env.WIX_SITE_ID?.trim() || WIX_DEFAULT_SITE_ID };
}

export function isWixStorageKey(key: string): boolean {
  return key.startsWith(WIX_STORAGE_KEY_PREFIX);
}

export function wixFileIdFromStorageKey(key: string): string {
  return key.slice(WIX_STORAGE_KEY_PREFIX.length);
}

/**
 * Id do arquivo quando a URL já é do Wix Media
 * (`https://static.wixstatic.com/media/<fileId>[/v1/fill/...]`). Serve para
 * reaproveitar a foto que já está no Wix em vez de enviar uma cópia.
 */
export function wixFileIdFromStaticUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'static.wixstatic.com') return null;
    const match = /^\/media\/([^/]+)/.exec(parsed.pathname);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/** Destino padrão quando a chamada não diz o evento: categoria do mês, pelo `path`. */
export function destinoFromPath(path: string, now: Date = new Date()): WixMediaDestino {
  const known: Array<[RegExp, WixMediaDestino]> = [
    [/\/situacao\//, { tipo: 'restrito', categoria: 'Anexos de situação' }],
    // VL6 Business: currículos são dado pessoal (Restrito); vitrine das
    // páginas (logo, portfólio, catálogo) é Institucional.
    [/\/business-curriculos\//, { tipo: 'restrito', categoria: 'Currículos' }],
    [/\/paramaconicas\//, { tipo: 'institucional', categoria: 'Paramaçônicas' }],
    [/\/business\//, { tipo: 'institucional', categoria: 'VL6 Business' }],
    [/\/(negocios|afiliacoes)\//, { tipo: 'institucional', categoria: 'Guia de negócios' }],
    [/\/family-persons\//, { tipo: 'restrito', categoria: 'Família' }],
    [/\/members\//, { tipo: 'restrito', categoria: 'Fotos de Irmãos' }],
    [/\/files\//, { tipo: 'restrito', categoria: 'Documentos' }],
    [/\/hero\//, { tipo: 'institucional', categoria: 'Site e identidade visual' }],
    [/\/biblioteca\//, { tipo: 'institucional', categoria: 'Biblioteca' }],
    [/\/agenda\//, { tipo: 'mes', data: now, categoria: 'Capas de eventos' }],
    [/\/gallery\//, { tipo: 'mes', data: now, categoria: 'Galeria' }],
    [/\/contributions\//, { tipo: 'mes', data: now, categoria: 'Contribuições dos Irmãos' }],
  ];
  for (const [pattern, destino] of known) {
    if (pattern.test(path)) return destino;
  }
  return { tipo: 'mes', data: now, categoria: 'Acervo' };
}

interface WixFolder {
  id?: string;
  displayName?: string;
  parentFolderId?: string;
  state?: string;
}

interface WixFileDescriptor {
  id?: string;
  url?: string;
  sizeInBytes?: string | number;
}

export class WixMediaStorageAdapter {
  private readonly folderCache = new Map<string, Promise<string>>();

  constructor(
    private readonly config: WixMediaConfig,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  private async request(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Record<string, unknown>> {
    const response = await this.fetchFn(`${WIX_API_BASE}${path}`, {
      method,
      headers: {
        // Chave de API do Wix vai crua no Authorization, sem "Bearer".
        Authorization: this.config.apiKey,
        'wix-site-id': this.config.siteId,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const text = await response.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }
    if (!response.ok) {
      const detail = typeof parsed.message === 'string' ? parsed.message.slice(0, 240) : '';
      throw new Error(`Wix Media respondeu ${response.status}${detail ? `: ${detail}` : ''}.`);
    }
    return parsed;
  }

  /** Subpastas ativas de uma pasta (todas as páginas). */
  async listFolders(parentFolderId: string): Promise<WixFolder[]> {
    const folders: WixFolder[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 20; page += 1) {
      const query = new URLSearchParams({ parentFolderId, 'paging.limit': '100' });
      if (cursor) query.set('paging.cursor', cursor);
      const result = await this.request('GET', `/site-media/v1/folders?${query.toString()}`);
      const batch = Array.isArray(result.folders) ? (result.folders as WixFolder[]) : [];
      folders.push(...batch.filter((folder) => !folder.state || folder.state === 'OK'));
      const next = (result.nextCursor as { cursors?: { next?: string | null } } | undefined)
        ?.cursors?.next;
      if (!next || batch.length === 0) break;
      cursor = next;
    }
    return folders;
  }

  private async findOrCreateFolder(parentFolderId: string, displayName: string): Promise<string> {
    const target = displayName.normalize('NFC').toLocaleLowerCase('pt-BR');
    const existing = (await this.listFolders(parentFolderId)).find(
      (folder) => folder.displayName?.normalize('NFC').toLocaleLowerCase('pt-BR') === target,
    );
    if (existing?.id) return existing.id;
    const created = await this.request('POST', '/site-media/v1/folders', {
      displayName,
      parentFolderId,
    });
    const id = (created.folder as WixFolder | undefined)?.id;
    if (!id) throw new Error(`O Wix não devolveu o identificador da pasta "${displayName}".`);
    return id;
  }

  /**
   * Garante a árvore de pastas e devolve o id da última. Guarda a promessa
   * por caminho, então envios em paralelo do mesmo evento não criam pastas
   * duplicadas na mesma execução.
   */
  async ensureFolderPath(segments: string[]): Promise<string> {
    let parentId = WIX_MEDIA_ROOT;
    for (let index = 0; index < segments.length; index += 1) {
      const key = segments.slice(0, index + 1).join('/');
      let pending = this.folderCache.get(key);
      if (!pending) {
        pending = this.findOrCreateFolder(parentId, segments[index]!);
        this.folderCache.set(key, pending);
        pending.catch(() => this.folderCache.delete(key));
      }
      parentId = await pending;
    }
    return parentId;
  }

  /**
   * Id da pasta pelo caminho, só se ela já existir (não cria nada).
   * Usado na conferência antes de mandar arquivo para a lixeira.
   */
  async findFolderPath(segments: string[]): Promise<string | null> {
    let parentId = WIX_MEDIA_ROOT;
    for (const segment of segments) {
      const target = segment.normalize('NFC').toLocaleLowerCase('pt-BR');
      const found = (await this.listFolders(parentId)).find(
        (folder) => folder.displayName?.normalize('NFC').toLocaleLowerCase('pt-BR') === target,
      );
      if (!found?.id) return null;
      parentId = found.id;
    }
    return parentId;
  }

  /** Pasta onde o arquivo está hoje no Gerenciador de Mídia (null se não houver). */
  async getFileParentFolderId(fileId: string): Promise<string | null> {
    const query = new URLSearchParams({ fileId });
    const result = await this.request(
      'GET',
      `/site-media/v1/files/get-file-by-id?${query.toString()}`,
    );
    const file = result.file as (WixFileDescriptor & { parentFolderId?: string }) | undefined;
    return typeof file?.parentFolderId === 'string' && file.parentFolderId
      ? file.parentFolderId
      : null;
  }

  async folderIdFor(destino: WixMediaDestino): Promise<string> {
    return this.ensureFolderPath(buildWixMediaFolderPath(destino));
  }

  /**
   * URL de envio direto (o navegador manda o arquivo ao Wix sem passar pela
   * função da Vercel, que tem teto de 4,5 MB por requisição).
   */
  async generateUploadUrl(input: {
    fileName: string;
    mimeType: string;
    sizeBytes?: number;
    destino: WixMediaDestino;
    /** Privado: o link público responde 403; só `getDownloadUrl` (link temporário) baixa. */
    privado?: boolean;
  }): Promise<string> {
    const parentFolderId = await this.folderIdFor(input.destino);
    const result = await this.request('POST', '/site-media/v1/files/generate-upload-url', {
      mimeType: input.mimeType,
      fileName: input.fileName,
      ...(input.sizeBytes ? { sizeInBytes: String(input.sizeBytes) } : {}),
      parentFolderId,
      private: input.privado === true,
      labels: ['portal-do-irmao'],
    });
    const uploadUrl = typeof result.uploadUrl === 'string' ? result.uploadUrl : null;
    if (!uploadUrl) throw new Error('O Wix não devolveu a URL de envio.');
    return uploadUrl;
  }

  async upload(
    input: UploadFileInput,
    options: { privado?: boolean } = {},
  ): Promise<UploadFileResult> {
    const fileName = input.path.split('/').pop() || 'arquivo';
    const uploadUrl = await this.generateUploadUrl({
      fileName,
      mimeType: input.contentType,
      sizeBytes: input.buffer.byteLength,
      destino: input.destino ?? destinoFromPath(input.path),
      privado: options.privado,
    });
    const target = new URL(uploadUrl);
    target.searchParams.set('filename', fileName);
    const response = await this.fetchFn(target.toString(), {
      method: 'PUT',
      headers: { 'Content-Type': input.contentType },
      body: new Uint8Array(input.buffer),
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
    });
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`Envio ao Wix Media falhou (${response.status}).`);
    }
    let file: WixFileDescriptor | undefined;
    try {
      file = (JSON.parse(text) as { file?: WixFileDescriptor }).file;
    } catch {
      file = undefined;
    }
    if (!file?.id || !file.url) {
      throw new Error('O Wix não devolveu o arquivo enviado.');
    }
    return {
      url: file.url,
      sizeBytes: input.buffer.byteLength,
      storageKey: `${WIX_STORAGE_KEY_PREFIX}${file.id}`,
      provider: 'wix_media',
    };
  }

  async getDownloadUrl(storageKey: string): Promise<string> {
    const result = await this.request('POST', '/site-media/v1/files/generate-file-download-url', {
      fileId: wixFileIdFromStorageKey(storageKey),
      expirationInMinutes: 60,
    });
    const first = Array.isArray(result.downloadUrls)
      ? (result.downloadUrls[0] as { url?: string } | undefined)
      : undefined;
    if (!first?.url) throw new Error('O Wix não devolveu a URL de download.');
    return first.url;
  }

  /** Vai para a lixeira do Wix (recuperável), nunca exclusão permanente. */
  async delete(storageKey: string): Promise<void> {
    await this.request('POST', '/site-media/v1/bulk/files/delete', {
      fileIds: [wixFileIdFromStorageKey(storageKey)],
    });
  }
}

/**
 * Armazenamento do Portal: envia ao Wix Media quando `WIX_API_KEY` existe,
 * senão ao Vercel Blob. Lê e apaga dos dois, pela chave.
 *
 * `delete(path)` também aceita o `path` usado no `upload` desta mesma
 * instância: as rotinas de desfazer envio órfão chamam `delete(path)`.
 */
export class PortalMediaStorage {
  private readonly blob = new VercelBlobStorageAdapter();
  private readonly wix: WixMediaStorageAdapter | null;
  private readonly keysByPath = new Map<string, string>();

  constructor(options: { env?: Record<string, string | undefined>; fetchFn?: FetchFn } = {}) {
    const config = readWixMediaConfig(options.env);
    this.wix = config ? new WixMediaStorageAdapter(config, options.fetchFn) : null;
  }

  get usesWix(): boolean {
    return this.wix !== null;
  }

  async upload(input: UploadFileInput): Promise<UploadFileResult> {
    const result = this.wix ? await this.wix.upload(input) : await this.blob.upload(input);
    this.keysByPath.set(input.path, result.storageKey);
    return result;
  }

  private resolve(key: string): string {
    return this.keysByPath.get(key) ?? key;
  }

  private requireWix(): WixMediaStorageAdapter {
    if (!this.wix) throw new Error('WIX_API_KEY não configurada para ler arquivo do Wix Media.');
    return this.wix;
  }

  async getDownloadUrl(key: string): Promise<string> {
    const resolved = this.resolve(key);
    if (isWixStorageKey(resolved)) return this.requireWix().getDownloadUrl(resolved);
    return this.blob.getDownloadUrl(resolved);
  }

  /**
   * Confere, sem criar pasta, se o arquivo do Wix está exatamente na pasta
   * informada. Sem Wix configurado, ou em qualquer falha, responde false:
   * na dúvida, nada vai para a lixeira.
   */
  async wixFileIsInFolder(fileId: string, segments: string[]): Promise<boolean> {
    if (!this.wix) return false;
    try {
      const [folderId, parentId] = await Promise.all([
        this.wix.findFolderPath(segments),
        this.wix.getFileParentFolderId(fileId),
      ]);
      return folderId !== null && parentId !== null && folderId === parentId;
    } catch {
      return false;
    }
  }

  async delete(key: string): Promise<void> {
    const resolved = this.resolve(key);
    if (isWixStorageKey(resolved)) return this.requireWix().delete(resolved);
    return this.blob.delete(resolved);
  }
}

export function createMediaStorage(): PortalMediaStorage {
  return new PortalMediaStorage();
}
