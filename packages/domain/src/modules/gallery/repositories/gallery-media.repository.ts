import type { GalleryMedia } from '../entities/gallery-media.entity';

export interface IGalleryMediaRepository {
  findById(id: string): Promise<GalleryMedia | null>;
  listByAlbum(albumId: string): Promise<GalleryMedia[]>;
  /** Mídias do tenant com denúncia aberta, para a fila da Administração. */
  listWithOpenReports(tenantId: string): Promise<GalleryMedia[]>;
  create(media: GalleryMedia): Promise<void>;
  update(media: GalleryMedia): Promise<void>;
}
