import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import { ForbiddenError, ValidationError } from '../../../shared/result';
import {
  FixedClock,
  InMemoryGalleryAlbumRepository,
  InMemoryGalleryMediaRepository,
  InMemoryParamasonicEntityRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { ParamasonicEntity } from '../entities/paramasonic-entity.entity';
import {
  AddParamasonicEntityPhotoUseCase,
  ListParamasonicEntityPhotosUseCase,
  SetParamasonicEntityPhotoStateUseCase,
} from './paramasonic-entity-photos.use-cases';

const base = {
  tenantId: 't1',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  createdBy: 'u',
  updatedBy: 'u',
  deletedAt: null,
  status: 'active' as const,
  ativo: true,
};
const manager: AuthContext = {
  uid: 'gestor',
  tenantId: 't1',
  roleId: 'r',
  permissions: ['paramasonicEntity:read'],
};
const other: AuthContext = {
  uid: 'outro',
  tenantId: 't1',
  roleId: 'r',
  permissions: ['paramasonicEntity:read'],
};

async function setup() {
  const entities = new InMemoryParamasonicEntityRepository();
  await entities.create({
    ...base,
    id: 'e1',
    kind: 'demolay',
    name: 'Capítulo X',
    shortName: 'DeMolays',
    unitNumber: null,
    parentUnitName: 'Loja',
    situacao: 'ativa',
    crestUrl: null,
    logoUrl: null,
    modules: { people: true, agenda: true, content: true, publicPage: true },
    managerUserIds: ['gestor'],
  } as ParamasonicEntity);
  const deps = {
    galleryAlbumRepository: new InMemoryGalleryAlbumRepository(),
    galleryMediaRepository: new InMemoryGalleryMediaRepository(),
    paramasonicEntityRepository: entities,
    clock: new FixedClock(new Date('2026-12-07T00:00:00Z')),
    idGenerator: new SequentialIdGenerator(),
  };
  return deps;
}

const input = {
  entityId: 'e1',
  url: 'https://blob/foto.jpg',
  legenda: 'Reunião do Capítulo',
  authorizationKind: 'responsavel_legal' as const,
  authorizationNote: null,
  publicar: true,
  publicarNoSite: true,
};

describe('fotos da entidade paramaçônica', () => {
  it('gestor envia foto com autorização, e a foto vai para o álbum da entidade', async () => {
    const deps = await setup();
    const result = await new AddParamasonicEntityPhotoUseCase(deps).execute(manager, input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.imageAuthorization?.declaredBy).toBe('gestor');
    expect(result.value.publicationState).toBe('publicado');
    expect(result.value.publicarNoSite).toBe(true);
  });

  it('recusa foto para o site público sem declaração de autorização de imagem', async () => {
    const deps = await setup();
    const result = await new AddParamasonicEntityPhotoUseCase(deps).execute(manager, {
      ...input,
      authorizationKind: null,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBeInstanceOf(ValidationError);
  });

  it('foto só para a comunidade logada dispensa a declaração', async () => {
    const deps = await setup();
    const result = await new AddParamasonicEntityPhotoUseCase(deps).execute(manager, {
      ...input,
      authorizationKind: null,
      publicarNoSite: false,
    });
    expect(result.ok && result.value.imageAuthorization).toBeNull();
    expect(result.ok && result.value.publicationState).toBe('publicado');
  });

  it('foto sem autorização não vai ao site depois', async () => {
    const deps = await setup();
    const added = await new AddParamasonicEntityPhotoUseCase(deps).execute(manager, {
      ...input,
      authorizationKind: null,
      publicarNoSite: false,
    });
    if (!added.ok) throw new Error('setup');
    const result = await new SetParamasonicEntityPhotoStateUseCase(deps).execute(manager, {
      entityId: 'e1',
      mediaId: added.value.id,
      state: 'publicado',
      publicarNoSite: true,
    });
    expect(!result.ok && result.error).toBeInstanceOf(ValidationError);
  });

  it('quem não é gestor da entidade não envia foto', async () => {
    const deps = await setup();
    const result = await new AddParamasonicEntityPhotoUseCase(deps).execute(other, input);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBeInstanceOf(ForbiddenError);
  });

  it('rascunho não vai ao site e Irmãos comuns só veem as publicadas', async () => {
    const deps = await setup();
    const add = new AddParamasonicEntityPhotoUseCase(deps);
    await add.execute(manager, input);
    const draft = await add.execute(manager, { ...input, publicar: false });
    expect(draft.ok && draft.value.publicarNoSite).toBe(false);

    const list = new ListParamasonicEntityPhotosUseCase(deps);
    expect(await list.execute(manager, 'e1')).toHaveLength(2);
    expect(await list.execute(other, 'e1')).toHaveLength(1);
  });

  it('encerrar tira a foto da vista dos demais e do site', async () => {
    const deps = await setup();
    const added = await new AddParamasonicEntityPhotoUseCase(deps).execute(manager, input);
    if (!added.ok) throw new Error('setup');
    const result = await new SetParamasonicEntityPhotoStateUseCase(deps).execute(manager, {
      entityId: 'e1',
      mediaId: added.value.id,
      state: 'encerrado',
    });
    expect(result.ok && result.value.publicarNoSite).toBe(false);
    expect(await new ListParamasonicEntityPhotosUseCase(deps).execute(other, 'e1')).toHaveLength(0);
  });
});
