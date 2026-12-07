import { IMAGE_AUTHORIZATION_KINDS, type ImageAuthorizationKind } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  err,
  ok,
  type Result,
} from '../../../shared/result';
import type { GalleryAlbum } from '../../gallery/entities/gallery-album.entity';
import type { GalleryMedia } from '../../gallery/entities/gallery-media.entity';
import type { IGalleryAlbumRepository } from '../../gallery/repositories/gallery-album.repository';
import type { IGalleryMediaRepository } from '../../gallery/repositories/gallery-media.repository';
import { canManageParamasonicEntity } from '../lib/can-manage-paramasonic-entity';
import type { IParamasonicEntityRepository } from '../repositories/paramasonic-entity.repository';

const ALBUM_CATEGORY = 'paramaconica';
const MAX_CAPTION = 200;

export interface ParamasonicEntityPhotosDeps {
  galleryAlbumRepository: IGalleryAlbumRepository;
  galleryMediaRepository: IGalleryMediaRepository;
  paramasonicEntityRepository: IParamasonicEntityRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

async function findEntityAlbum(
  deps: ParamasonicEntityPhotosDeps,
  tenantId: string,
  entityId: string,
): Promise<GalleryAlbum | null> {
  const albums = await deps.galleryAlbumRepository.listByTenant(tenantId, ALBUM_CATEGORY);
  return albums.find((a) => a.paramasonicEntityId === entityId && !a.deletedAt) ?? null;
}

export interface AddParamasonicEntityPhotoInput {
  entityId: string;
  /** URL já enviada ao armazenamento pela camada web. */
  url: string;
  legenda: string | null;
  authorizationKind: ImageAuthorizationKind | null;
  authorizationNote: string | null;
  /** `true` publica já; `false` salva como rascunho. */
  publicar: boolean;
  /** `true` libera também no site da Loja (conteúdo aberto). */
  publicarNoSite: boolean;
}

/**
 * Gestor da entidade envia uma foto. A declaração de autorização de imagem é
 * obrigatória, inclusive para rascunho, e fica gravada com autor e data. A
 * foto vai para o álbum da própria entidade, criado na primeira vez.
 */
export class AddParamasonicEntityPhotoUseCase {
  constructor(private readonly deps: ParamasonicEntityPhotosDeps) {}

  async execute(
    ctx: AuthContext,
    input: AddParamasonicEntityPhotoInput,
  ): Promise<Result<GalleryMedia>> {
    const entity = await this.deps.paramasonicEntityRepository.findById(input.entityId);
    if (!entity || entity.tenantId !== ctx.tenantId || entity.deletedAt) {
      return err(new NotFoundError('ParamasonicEntity', input.entityId));
    }
    if (!canManageParamasonicEntity(ctx, entity)) {
      return err(new ForbiddenError('paramasonicEntity:not-a-manager'));
    }
    const goesToSite = input.publicar && input.publicarNoSite;
    const hasAuthorization =
      !!input.authorizationKind && IMAGE_AUTHORIZATION_KINDS.includes(input.authorizationKind);
    if (goesToSite && !hasAuthorization) {
      return err(
        new ValidationError('Para exibir a foto no site público, declare a autorização de imagem.'),
      );
    }
    const legenda = input.legenda?.trim() || null;
    if (legenda && legenda.length > MAX_CAPTION) {
      return err(new ValidationError(`A legenda deve ter no máximo ${MAX_CAPTION} caracteres.`));
    }

    const now = this.deps.clock.now();
    let album = await findEntityAlbum(this.deps, ctx.tenantId, entity.id);
    if (!album) {
      album = {
        id: this.deps.idGenerator.next(),
        tenantId: ctx.tenantId,
        titulo: entity.shortName,
        categoria: ALBUM_CATEGORY,
        capaUrl: null,
        dataEvento: now,
        paramasonicEntityId: entity.id,
        createdAt: now,
        updatedAt: now,
        createdBy: ctx.uid,
        updatedBy: ctx.uid,
        deletedAt: null,
        status: 'active',
        ativo: true,
      };
      await this.deps.galleryAlbumRepository.create(album);
    }

    const existing = await this.deps.galleryMediaRepository.listByAlbum(album.id);
    const media: GalleryMedia = {
      id: this.deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      albumId: album.id,
      tipo: 'foto',
      url: input.url,
      urlMiniatura: null,
      ordem: existing.length,
      legenda,
      imageAuthorization:
        hasAuthorization && input.authorizationKind
          ? {
              kind: input.authorizationKind,
              declaredBy: ctx.uid,
              declaredAt: now.toISOString(),
              observacao: input.authorizationNote?.trim() || null,
            }
          : null,
      publicationState: input.publicar ? 'publicado' : 'rascunho',
      publicarNoSite: input.publicar && input.publicarNoSite,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };
    await this.deps.galleryMediaRepository.create(media);
    return ok(media);
  }
}

export interface SetParamasonicEntityPhotoStateInput {
  entityId: string;
  mediaId: string;
  state: 'rascunho' | 'publicado' | 'encerrado';
  publicarNoSite?: boolean;
}

/** Publica, volta a rascunho ou encerra uma foto da entidade, sem apagá-la. */
export class SetParamasonicEntityPhotoStateUseCase {
  constructor(private readonly deps: ParamasonicEntityPhotosDeps) {}

  async execute(
    ctx: AuthContext,
    input: SetParamasonicEntityPhotoStateInput,
  ): Promise<Result<GalleryMedia>> {
    const entity = await this.deps.paramasonicEntityRepository.findById(input.entityId);
    if (!entity || entity.tenantId !== ctx.tenantId || entity.deletedAt) {
      return err(new NotFoundError('ParamasonicEntity', input.entityId));
    }
    if (!canManageParamasonicEntity(ctx, entity)) {
      return err(new ForbiddenError('paramasonicEntity:not-a-manager'));
    }
    const media = await this.deps.galleryMediaRepository.findById(input.mediaId);
    const album = media ? await this.deps.galleryAlbumRepository.findById(media.albumId) : null;
    if (!media || !album || album.paramasonicEntityId !== entity.id || media.deletedAt) {
      return err(new NotFoundError('GalleryMedia', input.mediaId));
    }
    const goesToSite =
      input.state === 'publicado' && (input.publicarNoSite ?? media.publicarNoSite);
    if (goesToSite && !media.imageAuthorization) {
      return err(
        new ValidationError(
          'Sem autorização de imagem registrada, a foto não pode ir ao site público.',
        ),
      );
    }
    const updated: GalleryMedia = {
      ...media,
      publicationState: input.state,
      publicarNoSite:
        input.state === 'publicado'
          ? (input.publicarNoSite ?? media.publicarNoSite ?? false)
          : false,
      updatedAt: this.deps.clock.now(),
      updatedBy: ctx.uid,
    };
    await this.deps.galleryMediaRepository.update(updated);
    return ok(updated);
  }
}

/**
 * Fotos da entidade para a página dela: gestores veem todas (com a situação);
 * os demais veem só as publicadas e não suspensas por denúncia.
 */
export class ListParamasonicEntityPhotosUseCase {
  constructor(private readonly deps: ParamasonicEntityPhotosDeps) {}

  async execute(ctx: AuthContext, entityId: string): Promise<GalleryMedia[]> {
    requirePermission(ctx, 'paramasonicEntity:read');
    const entity = await this.deps.paramasonicEntityRepository.findById(entityId);
    if (!entity || entity.tenantId !== ctx.tenantId || entity.deletedAt) return [];
    const album = await findEntityAlbum(this.deps, ctx.tenantId, entityId);
    if (!album) return [];
    const media = (await this.deps.galleryMediaRepository.listByAlbum(album.id)).filter(
      (m) => !m.deletedAt,
    );
    if (canManageParamasonicEntity(ctx, entity)) return media;
    return media.filter((m) => m.publicationState === 'publicado' && !m.suspensaPorDenuncia);
  }
}
