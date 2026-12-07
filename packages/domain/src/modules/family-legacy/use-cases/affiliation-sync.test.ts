import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import { ForbiddenError, ValidationError } from '../../../shared/result';
import {
  FixedClock,
  InMemoryMemberRepository,
  InMemoryParamasonicEntityMemberRepository,
  InMemoryParamasonicEntityRepository,
  InMemoryPersonFraternalRecordRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { Member } from '../../membership/entities/member.entity';
import type { ParamasonicEntity } from '../entities/paramasonic-entity.entity';
import type { PersonFraternalRecord } from '../entities/person-fraternal-record.entity';
import { syncMemberAffiliation } from '../lib/sync-member-affiliation';
import { AddOwnParamasonicAffiliationUseCase } from './add-own-paramasonic-affiliation.use-case';
import { LinkAvailableAffiliationsUseCase } from './link-available-affiliations.use-case';
import { UnlinkMemberAffiliationUseCase } from './unlink-member-affiliation.use-case';

const ctx: AuthContext = { uid: 'u1', tenantId: 't1', roleId: 'r', permissions: [] };
const admin: AuthContext = { ...ctx, permissions: ['paramasonicEntity:manage'] };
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
const now = new Date('2026-12-07T00:00:00Z');

async function setup(situacao = 'ativo') {
  const members = new InMemoryMemberRepository();
  const entities = new InMemoryParamasonicEntityRepository();
  const entries = new InMemoryParamasonicEntityMemberRepository();
  const records = new InMemoryPersonFraternalRecordRepository();
  await members.create({
    ...base,
    id: 'm1',
    nomeCompleto: 'Irmão A',
    situacao,
  } as unknown as Member);
  await entities.create({
    ...base,
    id: 'e1',
    kind: 'demolay',
    name: 'Capítulo X',
    shortName: 'X',
    unitNumber: null,
    parentUnitName: 'Loja',
    situacao: 'ativa',
    crestUrl: null,
    logoUrl: null,
    modules: { people: true, agenda: true, content: true, publicPage: true },
    managerUserIds: [],
  } as ParamasonicEntity);
  const deps = {
    personFraternalRecordRepository: records,
    paramasonicEntityMemberRepository: entries,
    paramasonicEntityRepository: entities,
    memberRepository: members,
    clock: new FixedClock(now),
    idGenerator: new SequentialIdGenerator(),
  };
  return { deps, members, entities, entries, records };
}

describe('AddOwnParamasonicAffiliationUseCase', () => {
  it('Maçom ativo inclui a própria afiliação, sem permissão especial, ligada nos dois lados', async () => {
    const { deps, records, entries } = await setup();
    const result = await new AddOwnParamasonicAffiliationUseCase(deps).execute(ctx, 'm1', {
      entityId: 'e1',
      cargo: 'Mestre Conselheiro',
      dataIngresso: new Date('2004-03-01'),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const record = await records.findById(result.value.record.id);
    const entry = await entries.findById(result.value.entry.id);
    expect(record?.cargos).toEqual(['Mestre Conselheiro']);
    expect(record?.paramasonicEntityMemberId).toBe(entry?.id);
    expect(entry?.fraternalRecordId).toBe(record?.id);
    expect(entry?.dataIngresso).toEqual(new Date('2004-03-01'));
  });

  it('recusa quem não é Maçom ativo', async () => {
    const { deps } = await setup('inativo');
    const result = await new AddOwnParamasonicAffiliationUseCase(deps).execute(ctx, 'm1', {
      entityId: 'e1',
      cargo: null,
      dataIngresso: null,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBeInstanceOf(ForbiddenError);
  });

  it('recusa afiliação repetida', async () => {
    const { deps } = await setup();
    const useCase = new AddOwnParamasonicAffiliationUseCase(deps);
    const input = { entityId: 'e1', cargo: null, dataIngresso: null };
    await useCase.execute(ctx, 'm1', input);
    const again = await useCase.execute(ctx, 'm1', input);
    expect(again.ok).toBe(false);
    if (again.ok) return;
    expect(again.error).toBeInstanceOf(ValidationError);
  });
});

describe('sincronização de edição e desvínculo', () => {
  it('troca o cargo e a data no registro do Irmão quando o integrante é editado', async () => {
    const { deps, records, entries } = await setup();
    const added = await new AddOwnParamasonicAffiliationUseCase(deps).execute(ctx, 'm1', {
      entityId: 'e1',
      cargo: 'Escrivão',
      dataIngresso: new Date('2004-03-01'),
    });
    if (!added.ok) throw new Error('setup');
    const entry = {
      ...added.value.entry,
      cargo: 'Mestre Conselheiro',
      dataIngresso: new Date('2005-01-01'),
    };
    await entries.update(entry);
    const member = (await deps.memberRepository.findById('m1'))!;
    const entity = (await deps.paramasonicEntityRepository.findById('e1'))!;

    await syncMemberAffiliation(deps, {
      ctx,
      member,
      entity,
      now,
      entry,
      previous: { cargo: 'Escrivão', dataIngresso: new Date('2004-03-01') },
      sourceDescription: 't',
    });

    const record = await records.findById(added.value.record.id);
    expect(record?.cargos).toEqual(['Mestre Conselheiro']);
    expect(record?.dataIniciacao).toEqual(new Date('2005-01-01'));
  });

  it('desvincular mantém os dois registros', async () => {
    const { deps, records, entries } = await setup();
    const added = await new AddOwnParamasonicAffiliationUseCase(deps).execute(ctx, 'm1', {
      entityId: 'e1',
      cargo: null,
      dataIngresso: null,
    });
    if (!added.ok) throw new Error('setup');

    const result = await new UnlinkMemberAffiliationUseCase(deps).execute(
      admin,
      added.value.record.id,
    );

    expect(result.ok).toBe(true);
    expect((await records.findById(added.value.record.id))?.paramasonicEntityMemberId).toBeNull();
    expect((await entries.findById(added.value.entry.id))?.fraternalRecordId).toBeNull();
  });
});

describe('LinkAvailableAffiliationsUseCase', () => {
  it('liga em lote afiliação existente por tipo e nome, sem duplicar ao repetir', async () => {
    const { deps, records, entries } = await setup();
    await records.create({
      ...base,
      id: 'r1',
      personKind: 'member',
      personId: 'm1',
      affiliationKind: 'demolay',
      organizacaoNome: 'capitulo x',
      unidadeTipo: 'chapter',
      cargos: ['Orador'],
      titulos: [],
      dataIniciacao: new Date('2001-01-01'),
      visibility: 'members',
      reviewStatus: 'verified',
      sourceKind: 'official_source',
    } as unknown as PersonFraternalRecord);
    const useCase = new LinkAvailableAffiliationsUseCase(deps);

    const first = await useCase.execute(admin);
    const second = await useCase.execute(admin);

    expect(first.ok && first.value.vinculadas).toBe(1);
    expect(second.ok && second.value.jaVinculadas).toBe(1);
    expect(await entries.listByEntity('t1', 'e1')).toHaveLength(1);
  });
});
