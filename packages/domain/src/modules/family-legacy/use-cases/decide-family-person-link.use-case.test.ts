import { beforeEach, describe, expect, it } from 'vitest';
import type { PermissionKey } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import {
  FixedClock,
  InMemoryFamilyPersonRepository,
  InMemoryMemberRepository,
} from '../../../test/fakes';
import type { Member } from '../../membership/entities/member.entity';
import type { FamilyPerson } from '../entities/family-person.entity';
import { DecideFamilyPersonLinkUseCase } from './decide-family-person-link.use-case';

const ctx = (permissions: PermissionKey[] = []): AuthContext => ({
  uid: 'user-1',
  tenantId: 't1',
  roleId: 'r1',
  permissions,
});

function pessoa(id: string, managedByMemberId: string): FamilyPerson {
  const data = new Date('2026-01-01T00:00:00Z');
  return {
    id,
    tenantId: 't1',
    linkedMemberId: null,
    nomeCompleto: 'José Exemplo',
    nomeBusca: 'jose exemplo',
    fotoUrl: null,
    dataNascimento: null,
    dataFalecimento: null,
    lifeStatus: 'living',
    cidade: null,
    estado: null,
    pais: null,
    biografia: null,
    menorDeIdade: false,
    fraternalLinkStatus: 'unknown',
    visibility: 'members',
    reviewStatus: 'draft',
    sourceKind: 'self_declaration',
    sourceDescription: null,
    managedByMemberId,
    createdAt: data,
    updatedAt: data,
    createdBy: 'x',
    updatedBy: 'x',
    deletedAt: null,
    status: 'active',
    ativo: true,
  };
}

describe('DecideFamilyPersonLinkUseCase', () => {
  let pessoas: InMemoryFamilyPersonRepository;
  let useCase: DecideFamilyPersonLinkUseCase;

  beforeEach(async () => {
    pessoas = new InMemoryFamilyPersonRepository();
    const members = new InMemoryMemberRepository();
    await members.create({ id: 'jose', tenantId: 't1', deletedAt: null } as Member);
    await pessoas.create(pessoa('p1', 'luis'));
    await pessoas.create(pessoa('p2', 'paulo'));
    useCase = new DecideFamilyPersonLinkUseCase({
      familyPersonRepository: pessoas,
      memberRepository: members,
      clock: new FixedClock(),
    });
  });

  it('liga dois cadastros da mesma pessoa sem juntar nem apagar', async () => {
    const r = await useCase.execute(
      ctx(),
      'luis',
      'p1',
      { kind: 'familyPerson', id: 'p2' },
      'mesma',
    );
    expect(r.ok).toBe(true);
    expect((await pessoas.findById('p1'))?.mesmaPessoaIds).toEqual(['p2']);
    expect((await pessoas.findById('p2'))?.mesmaPessoaIds).toEqual(['p1']);
    expect((await pessoas.findById('p2'))?.managedByMemberId).toBe('paulo');
  });

  it('guarda o homônimo que é outra pessoa e desfaz', async () => {
    const outro = { kind: 'familyPerson' as const, id: 'p2' };
    await useCase.execute(ctx(), 'luis', 'p1', outro, 'mesma');
    await useCase.execute(ctx(), 'luis', 'p1', outro, 'diferente');
    expect((await pessoas.findById('p1'))?.mesmaPessoaIds).toEqual([]);
    expect((await pessoas.findById('p2'))?.homonimosDescartados).toEqual(['familyPerson:p1']);
    await useCase.execute(ctx(), 'luis', 'p1', outro, 'desfazer');
    expect((await pessoas.findById('p1'))?.homonimosDescartados).toEqual([]);
  });

  it('só a Secretaria ou o próprio Irmão liga a pessoa a um Irmão', async () => {
    const irmao = { kind: 'member' as const, id: 'jose' };
    expect((await useCase.execute(ctx(), 'luis', 'p1', irmao, 'mesma')).ok).toBe(false);
    expect((await useCase.execute(ctx(), 'jose', 'p1', irmao, 'mesma')).ok).toBe(true);
    expect((await pessoas.findById('p1'))?.linkedMemberId).toBe('jose');
    expect((await useCase.execute(ctx(), 'luis', 'p1', irmao, 'desfazer')).ok).toBe(true);
    expect((await pessoas.findById('p1'))?.linkedMemberId).toBeNull();
    expect((await useCase.execute(ctx(['member:update']), null, 'p1', irmao, 'mesma')).ok).toBe(
      true,
    );
  });

  it('recusa quem não cadastrou nenhum dos dois', async () => {
    const r = await useCase.execute(
      ctx(),
      'ana',
      'p1',
      { kind: 'familyPerson', id: 'p2' },
      'mesma',
    );
    expect(r.ok).toBe(false);
  });
});
