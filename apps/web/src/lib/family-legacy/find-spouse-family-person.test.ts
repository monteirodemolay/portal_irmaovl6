import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { findSpouseFamilyPerson } from './find-spouse-family-person';

type Rel = {
  fromKind: string;
  fromId: string;
  toKind: string;
  toId: string;
  relationKind: string;
  deletedAt: Date | null;
};

function containerCom(relacoes: Rel[], pessoas: Record<string, Record<string, unknown>>) {
  return {
    repositories: {
      familyRelationship: { listByEndpoint: vi.fn(async () => relacoes) },
      familyPerson: { findById: vi.fn(async (id: string) => pessoas[id] ?? null) },
    },
  } as never;
}

const pessoa = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  tenantId: 't1',
  deletedAt: null,
  managedByMemberId: 'm1',
  nomeCompleto: 'Cunhada Exemplo',
  fotoUrl: null,
  ...extra,
});

describe('findSpouseFamilyPerson', () => {
  it('acha a cunhada pelo vínculo de cônjuge, em qualquer direção', async () => {
    const container = containerCom(
      [
        { fromKind: 'member', fromId: 'm1', toKind: 'familyPerson', toId: 'p9', relationKind: 'parent_of', deletedAt: null },
        { fromKind: 'familyPerson', fromId: 'p1', toKind: 'member', toId: 'm1', relationKind: 'spouse_of', deletedAt: null },
      ],
      { p1: pessoa('p1'), p9: pessoa('p9') },
    );
    expect((await findSpouseFamilyPerson(container, 't1', 'm1'))?.id).toBe('p1');
  });

  it('ignora vínculo excluído, outro tenant e pessoa gerenciada por outro Irmão', async () => {
    const container = containerCom(
      [
        { fromKind: 'member', fromId: 'm1', toKind: 'familyPerson', toId: 'p1', relationKind: 'spouse_of', deletedAt: new Date() },
        { fromKind: 'member', fromId: 'm1', toKind: 'familyPerson', toId: 'p2', relationKind: 'spouse_of', deletedAt: null },
        { fromKind: 'member', fromId: 'm1', toKind: 'familyPerson', toId: 'p3', relationKind: 'partner_of', deletedAt: null },
        { fromKind: 'member', fromId: 'm1', toKind: 'member', toId: 'm2', relationKind: 'spouse_of', deletedAt: null },
      ],
      {
        p1: pessoa('p1'),
        p2: pessoa('p2', { tenantId: 'outro' }),
        p3: pessoa('p3', { managedByMemberId: 'm7' }),
      },
    );
    expect(await findSpouseFamilyPerson(container, 't1', 'm1')).toBeNull();
  });
});
