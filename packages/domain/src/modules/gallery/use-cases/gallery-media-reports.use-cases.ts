import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  err,
  ok,
  type Result,
} from '../../../shared/result';
import type { GalleryMedia } from '../entities/gallery-media.entity';
import type { IGalleryAlbumRepository } from '../repositories/gallery-album.repository';
import type { IGalleryMediaRepository } from '../repositories/gallery-media.repository';

const MIN_REASON = 5;
const MAX_REASON = 500;

export interface GalleryMediaReportDeps {
  galleryAlbumRepository: IGalleryAlbumRepository;
  galleryMediaRepository: IGalleryMediaRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

/** Foto suspensa por denúncia some para todos, exceto para a Administração da Galeria. */
export function isMediaVisibleToViewer(media: GalleryMedia, canManageGallery: boolean): boolean {
  if (media.deletedAt) return false;
  if (media.suspensaPorDenuncia && !canManageGallery) return false;
  return true;
}

/**
 * Qualquer membro logado denuncia qualquer foto do Portal. A foto sai de
 * circulação na hora e fica assim até a Administração decidir.
 */
export class ReportGalleryMediaUseCase {
  constructor(private readonly deps: GalleryMediaReportDeps) {}

  async execute(
    ctx: AuthContext,
    input: { mediaId: string; motivo: string },
  ): Promise<Result<GalleryMedia>> {
    const motivo = input.motivo.trim();
    if (motivo.length < MIN_REASON) {
      return err(new ValidationError('Conte, em poucas palavras, o motivo da denúncia.'));
    }
    if (motivo.length > MAX_REASON) {
      return err(new ValidationError(`O motivo deve ter no máximo ${MAX_REASON} caracteres.`));
    }
    const media = await this.deps.galleryMediaRepository.findById(input.mediaId);
    if (!media || media.tenantId !== ctx.tenantId || media.deletedAt) {
      return err(new NotFoundError('GalleryMedia', input.mediaId));
    }
    const reports = media.denuncias ?? [];
    if (reports.some((r) => r.situacao === 'aberta' && r.denunciante === ctx.uid)) {
      return err(new ConflictError('Você já denunciou esta foto. A Administração vai analisar.'));
    }
    const now = this.deps.clock.now();
    const updated: GalleryMedia = {
      ...media,
      denuncias: [
        ...reports,
        {
          id: this.deps.idGenerator.next(),
          denunciante: ctx.uid,
          em: now.toISOString(),
          motivo,
          situacao: 'aberta',
          decididaPor: null,
          decididaEm: null,
        },
      ],
      suspensaPorDenuncia: true,
      denunciaAberta: true,
      updatedAt: now,
      updatedBy: ctx.uid,
    };
    await this.deps.galleryMediaRepository.update(updated);
    return ok(updated);
  }
}

export interface ReportedGalleryMediaItem {
  media: GalleryMedia;
  albumTitulo: string;
}

/** Fila da Administração: fotos com denúncia aberta. */
export class ListReportedGalleryMediaUseCase {
  constructor(private readonly deps: GalleryMediaReportDeps) {}

  async execute(ctx: AuthContext): Promise<ReportedGalleryMediaItem[]> {
    requirePermission(ctx, 'gallery:manage');
    const medias = await this.deps.galleryMediaRepository.listWithOpenReports(ctx.tenantId);
    const items: ReportedGalleryMediaItem[] = [];
    for (const media of medias) {
      const album = await this.deps.galleryAlbumRepository.findById(media.albumId);
      items.push({ media, albumTitulo: album?.titulo ?? 'Álbum' });
    }
    return items;
  }
}

/**
 * Administração decide: `manter` devolve a foto à circulação; `remover` a
 * exclui (soft delete). Decide todas as denúncias abertas da foto de uma vez.
 */
export class ResolveGalleryMediaReportUseCase {
  constructor(private readonly deps: GalleryMediaReportDeps) {}

  async execute(
    ctx: AuthContext,
    input: { mediaId: string; decisao: 'manter' | 'remover' },
  ): Promise<Result<GalleryMedia>> {
    requirePermission(ctx, 'gallery:manage');
    const media = await this.deps.galleryMediaRepository.findById(input.mediaId);
    if (!media || media.tenantId !== ctx.tenantId || media.deletedAt) {
      return err(new NotFoundError('GalleryMedia', input.mediaId));
    }
    if (!media.denunciaAberta) {
      return err(new ConflictError('Esta foto não tem denúncia aberta.'));
    }
    const now = this.deps.clock.now();
    const situacao = input.decisao === 'remover' ? 'removida' : 'mantida';
    const denuncias = (media.denuncias ?? []).map((r) =>
      r.situacao === 'aberta'
        ? {
            ...r,
            situacao: situacao as 'mantida' | 'removida',
            decididaPor: ctx.uid,
            decididaEm: now.toISOString(),
          }
        : r,
    );
    const updated: GalleryMedia = {
      ...media,
      denuncias,
      suspensaPorDenuncia: false,
      denunciaAberta: false,
      deletedAt: input.decisao === 'remover' ? now : null,
      updatedAt: now,
      updatedBy: ctx.uid,
    };
    await this.deps.galleryMediaRepository.update(updated);
    return ok(updated);
  }
}
