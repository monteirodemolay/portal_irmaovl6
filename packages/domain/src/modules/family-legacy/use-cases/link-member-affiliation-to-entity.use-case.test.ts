import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import { ValidationError } from '../../../shared/result';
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
import { LinkMemberAffiliationToEntityUseCase } from './link-member-affiliation-to-entity.use-case';

const ctx: AuthContext = {
  uid: 'admin-1',
  tenantId: 't1',
  roleId: 'r1',
  permissions: ['paramasonicEntity:manage'],
};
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

async function scenario(kind: ParamasonicEntity['kind'] = 'demolay') {
  const members = new InMemoryMemberRepository();
  const entities = new InMemoryParamasonicEntityRepository();
  const entries = new InMemoryParamasonicEntityMemberRepository();
  const records = new InMemoryPersonFraternalRecordRepository();
  await members.create({ ...base, id: 'm1', nomeCompleto: 'Irmão A' } as unknown as Member);
  await entities.create({
    ...base,
    id: 'e1',
    kind,
    name: 'Capítulo X',
    shortName: 'X',
    unitNumber: '350',
    parentUnitName: 'Loja',
    situacao: 'ativa',
    crestUrl: null,
    logoUrl: null,
    modules: { people: true, agenda: true, content: true, publicPage: true },
    managerUserIds: [],
  } as ParamasonicEntity);
  const useCase = new LinkMemberAffiliationToEntityUseCase({
    personFraternalRecordRepository: records,
    paramasonicEntityMemberRepository: entries,
    paramasonicEntityRepository: entities,
    memberRepository: members,
    clock: new FixedClock(new Date('2026-12-07T00:00:00Z')),
    idGenerator: new SequentialIdGenerator(),
  });
  return { useCase, records, entries };
}

function record(over: Partial<PersonFraternalRecord> = {}): PersonFraternalRecord {
  return {
    ...base,
    id: 'r1',
    personKind: 'member',
    personId: 'm1',
    affiliationKind: 'demolay',
    organizacaoNome: 'Capítulo X',
    unidadeTipo: 'chapter',
    unidadeNome: null,
    unidadeNumero: null,
    cidade: null,
    estado: null,
    pais: null,
    potencia: null,
    rito: null,
    dataIniciacao: new Date('2003-05-10'),
    dataElevacao: null,
    dataExaltacao: null,
    grau: null,
    cargos: ['Mestre Conselheiro'],
    titulos: [],
    passouAoOrienteEternoEm: null,
    resumoLegado: null,
    visibility: 'members',
    reviewStatus: 'verified',
    sourceKind: 'official_source',
    sourceDescription: null,
    ...over,
  } as PersonFraternalRecord;
}

describe('LinkMemberAffiliationToEntityUseCase', () => {
  it('a partir da afiliação, cria o integrante com os mesmos dados e liga os dois lados', async () => {
    const { useCase, records, entries } = await scenario();
    await records.create(record());

    const result = await useCase.execute(ctx, { recordId: 'r1', entityId: 'e1' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.entry.memberId).toBe('m1');
    expect(result.value.entry.cargo).toBe('Mestre Conselheiro');
    expect(result.value.entry.dataIngresso).toEqual(new Date('2003-05-10'));
    expect(result.value.record.paramasonicEntityMemberId).toBe(result.value.entry.id);
    expect((await records.findById('r1'))?.paramasonicEntityId).toBe('e1');
    expect((await entries.findById(result.value.entry.id))?.fraternalRecordId).toBe('r1');
  });

  it('a partir do integrante, cria a afiliação do Irmão e não duplica ao repetir', async () => {
    const { useCase, records, entries } = await scenario('jobs_daughters');
    const added = await entries.create({
      ...base,
      id: 'in1',
      entityId: 'e1',
      memberId: 'm1',
      nomeCompleto: null,
      contato: null,
      cargo: 'Presidente',
      categoria: null,
      situacao: 'ativo',
      dataIngresso: new Date('2010-01-01'),
      conjugeDeMemberId: null,
    } as never);
    void added;

    const first = await useCase.execute(ctx, { entryId: 'in1', entityId: 'e1' });
    const second = await useCase.execute(ctx, { entryId: 'in1', entityId: 'e1' });

    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.value.record.id).toBe(first.value.record.id);
    expect(await records.listByPerson('t1', 'member', 'm1')).toHaveLength(1);
    expect(first.value.record.affiliationKind).toBe('jobs_daughters');
    expect(first.value.record.unidadeTipo).toBe('bethel');
    expect(first.value.record.cargos).toEqual(['Presidente']);
  });

  it('rejeita afiliação de tipo diferente da entidade', async () => {
    const { useCase, records } = await scenario();
    await records.create(record({ affiliationKind: 'jobs_daughters' }));

    const result = await useCase.execute(ctx, { recordId: 'r1', entityId: 'e1' });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBeInstanceOf(ValidationError);
  });

  it('exige permissão de gestão', async () => {
    const { useCase } = await scenario();
    await expect(
      useCase.execute({ ...ctx, permissions: [] }, { recordId: 'r1', entityId: 'e1' }),
    ).rejects.toThrow();
  });
});
