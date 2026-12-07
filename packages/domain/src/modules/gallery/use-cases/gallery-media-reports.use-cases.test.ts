import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import { ConflictError, ForbiddenError, ValidationError } from '../../../shared/result';
import {
  FixedClock,
  InMemoryGalleryAlbumRepository,
  InMemoryGalleryMediaRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import {
  isMediaVisibleToViewer,
  ListReportedGalleryMediaUseCase,
  ReportGalleryMediaUseCase,
  ResolveGalleryMediaReportUseCase,
} from './gallery-media-reports.use-cases';

const member: AuthContext = { uid: 'm1', tenantId: 't1', roleId: 'r', permissions: [] };
const admin: AuthContext = { ...member, uid: 'adm', permissions: ['gallery:manage'] };

async function setup() {
  const media = new InMemoryGalleryMediaRepository();
  const deps = {
    galleryAlbumRepository: new InMemoryGalleryAlbumRepository(),
    galleryMediaRepository: media,
    clock: new FixedClock(new Date('2026-12-07T00:00:00Z')),
    idGenerator: new SequentialIdGenerator(),
  };
  await media.create({
    id: 'f1',
    tenantId: 't1',
    albumId: 'a1',
    tipo: 'foto',
    url: 'u',
    urlMiniatura: null,
    ordem: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'x',
    updatedBy: 'x',
    deletedAt: null,
    status: 'active',
    ativo: true,
  });
  return deps;
}

describe('denúncia de foto', () => {
  it('qualquer membro denuncia, a foto é suspensa e some para os demais', async () => {
    const deps = await setup();
    const r = await new ReportGalleryMediaUseCase(deps).execute(member, {
      mediaId: 'f1',
      motivo: 'Me sinto constrangido',
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.suspensaPorDenuncia).toBe(true);
    expect(r.value.denunciaAberta).toBe(true);
    expect(isMediaVisibleToViewer(r.value, false)).toBe(false);
    expect(isMediaVisibleToViewer(r.value, true)).toBe(true);
  });

  it('recusa motivo curto e denúncia repetida', async () => {
    const deps = await setup();
    const uc = new ReportGalleryMediaUseCase(deps);
    const a = await uc.execute(member, { mediaId: 'f1', motivo: 'ok' });
    expect(!a.ok && a.error).toBeInstanceOf(ValidationError);
    await uc.execute(member, { mediaId: 'f1', motivo: 'Motivo válido' });
    const b = await uc.execute(member, { mediaId: 'f1', motivo: 'Motivo válido' });
    expect(!b.ok && b.error).toBeInstanceOf(ConflictError);
  });

  it('Administração mantém ou remove; membro comum não decide', async () => {
    const deps = await setup();
    await new ReportGalleryMediaUseCase(deps).execute(member, {
      mediaId: 'f1',
      motivo: 'Motivo válido',
    });
    const queue = await new ListReportedGalleryMediaUseCase(deps).execute(admin);
    expect(queue).toHaveLength(1);
    await expect(new ListReportedGalleryMediaUseCase(deps).execute(member)).rejects.toThrow();
    const resolve = new ResolveGalleryMediaReportUseCase(deps);
    await expect(
      resolve.execute(member, { mediaId: 'f1', decisao: 'manter' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    const kept = await resolve.execute(admin, { mediaId: 'f1', decisao: 'manter' });
    expect(kept.ok && kept.value.suspensaPorDenuncia).toBe(false);
    expect(kept.ok && kept.value.denuncias?.[0]?.situacao).toBe('mantida');

    await new ReportGalleryMediaUseCase(deps).execute(member, {
      mediaId: 'f1',
      motivo: 'Outra denúncia',
    });
    const removed = await resolve.execute(admin, { mediaId: 'f1', decisao: 'remover' });
    expect(removed.ok && removed.value.deletedAt).not.toBeNull();
  });
});
