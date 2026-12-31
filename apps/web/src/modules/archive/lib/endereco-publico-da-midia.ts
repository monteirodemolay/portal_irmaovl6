import type { ArchiveMedia, MediaAsset } from '@vl6/domain';
import { WIX_STORAGE_KEY_PREFIX } from '@vl6/infra';

/**
 * Endereço aberto de um arquivo do Acervo guardado no Wix, para a mesma foto
 * servir à notícia sem novo envio. Arquivo só da administração nunca tem.
 */
export function enderecoPublicoDaMidia(
  media: Pick<ArchiveMedia, 'accessLevel'>,
  asset: Pick<MediaAsset, 'storageKey'> | null,
): string | null {
  if (media.accessLevel === 'administracao') return null;
  if (!asset?.storageKey.startsWith(WIX_STORAGE_KEY_PREFIX)) return null;
  return `https://static.wixstatic.com/media/${asset.storageKey.slice(WIX_STORAGE_KEY_PREFIX.length)}`;
}
