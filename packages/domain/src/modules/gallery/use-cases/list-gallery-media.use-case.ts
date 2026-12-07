import type { AuthContext } from '../../../shared/auth-context';
import { hasPermission, requirePermission } from '../../../shared/auth-context';
import type { GalleryMedia } from '../entities/gallery-media.entity';
import { isMediaVisibleToViewer } from './gallery-media-reports.use-cases';
import type { IGalleryMediaRepository } from '../repositories/gallery-media.repository';

export interface ListGalleryMediaDeps {
  galleryMediaRepository: IGalleryMediaRepository;
}

export class ListGalleryMediaByAlbumUseCase {
  constructor(private readonly deps: ListGalleryMediaDeps) {}

  async execute(ctx: AuthContext, albumId: string): Promise<GalleryMedia[]> {
    requirePermission(ctx, 'gallery:read');
    const canManage = hasPermission(ctx, 'gallery:manage');
    const media = await this.deps.galleryMediaRepository.listByAlbum(albumId);
    return media.filter((m) => isMediaVisibleToViewer(m, canManage));
  }
}
