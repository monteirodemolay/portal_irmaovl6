import type { FraternalAffiliationKind, FraternalUnitKind } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import type { IIdGenerator } from '../../../shared/ports';
import type { Member } from '../../membership/entities/member.entity';
import type { ParamasonicEntity } from '../entities/paramasonic-entity.entity';
import type { ParamasonicEntityMember } from '../entities/paramasonic-entity-member.entity';
import type { PersonFraternalRecord } from '../entities/person-fraternal-record.entity';
import type { IParamasonicEntityMemberRepository } from '../repositories/paramasonic-entity-member.repository';
import type { IPersonFraternalRecordRepository } from '../repositories/person-fraternal-record.repository';

const UNIT_KIND_BY_AFFILIATION: Partial<Record<FraternalAffiliationKind, FraternalUnitKind>> = {
  demolay: 'chapter',
  castle: 'chapter',
  jobs_daughters: 'bethel',
  bee_circle: 'bethel',
  eastern_star: 'chapter',
  rainbow_girls: 'assembly',
  female_fraternity: 'fraternity',
};

export interface SyncMemberAffiliationDeps {
  personFraternalRecordRepository: IPersonFraternalRecordRepository;
  paramasonicEntityMemberRepository: IParamasonicEntityMemberRepository;
  idGenerator: IIdGenerator;
}

export interface SyncMemberAffiliationParams {
  ctx: AuthContext;
  member: Member;
  entity: ParamasonicEntity;
  now: Date;
  /** Registro de origem, quando o vínculo parte da trajetória do Irmão. */
  record?: PersonFraternalRecord | null;
  /** Integrante de origem, quando o vínculo parte do cadastro da entidade. */
  entry?: ParamasonicEntityMember | null;
  sourceDescription: string;
}

export interface SyncMemberAffiliationResult {
  record: PersonFraternalRecord;
  entry: ParamasonicEntityMember;
}

/**
 * Liga, nos dois sentidos, a afiliação paramaçônica de um Irmão
 * (`PersonFraternalRecord`) ao seu cadastro na entidade
 * (`ParamasonicEntityMember`), criando o lado que faltar e completando os
 * dados em comum (cargo, data de ingresso e iniciação) sem sobrescrever o que
 * já estiver preenchido. Idempotente: chamar de novo não duplica nada.
 */
export async function syncMemberAffiliation(
  deps: SyncMemberAffiliationDeps,
  params: SyncMemberAffiliationParams,
): Promise<SyncMemberAffiliationResult> {
  const { ctx, member, entity, now } = params;
  const actor = { updatedAt: now, updatedBy: ctx.uid };

  const [records, entries] = await Promise.all([
    deps.personFraternalRecordRepository.listByPerson(ctx.tenantId, 'member', member.id),
    deps.paramasonicEntityMemberRepository.listByEntity(ctx.tenantId, entity.id),
  ]);

  let entry =
    params.entry ??
    (params.record?.paramasonicEntityMemberId
      ? entries.find((e) => e.id === params.record?.paramasonicEntityMemberId)
      : undefined) ??
    entries.find((e) => e.memberId === member.id && !e.deletedAt) ??
    null;

  let record =
    params.record ??
    records.find((r) => entry?.fraternalRecordId && r.id === entry.fraternalRecordId) ??
    records.find(
      (r) =>
        r.affiliationKind === entity.kind &&
        (r.paramasonicEntityId === entity.id ||
          (!r.paramasonicEntityId && r.organizacaoNome === entity.name)),
    ) ??
    null;

  if (!record) {
    record = {
      id: deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      personKind: 'member',
      personId: member.id,
      affiliationKind: entity.kind,
      organizacaoNome: entity.name,
      unidadeTipo: UNIT_KIND_BY_AFFILIATION[entity.kind] ?? 'other',
      unidadeNome: entity.name,
      unidadeNumero: entity.unitNumber,
      cidade: null,
      estado: null,
      pais: null,
      potencia: null,
      rito: null,
      dataIniciacao: entry?.dataIngresso ?? null,
      dataElevacao: null,
      dataExaltacao: null,
      grau: null,
      cargos: entry?.cargo ? [entry.cargo] : [],
      titulos: [],
      passouAoOrienteEternoEm: null,
      resumoLegado: null,
      visibility: 'members',
      reviewStatus: 'verified',
      sourceKind: 'official_source',
      sourceDescription: params.sourceDescription,
      paramasonicEntityId: entity.id,
      paramasonicEntityMemberId: entry?.id ?? null,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };
    await deps.personFraternalRecordRepository.create(record);
  }

  if (!entry) {
    entry = {
      id: deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      entityId: entity.id,
      memberId: member.id,
      nomeCompleto: null,
      contato: null,
      cargo: record.cargos[0] ?? null,
      categoria: null,
      situacao: record.passouAoOrienteEternoEm ? 'inativo' : 'ativo',
      dataIngresso: record.dataIniciacao,
      conjugeDeMemberId: null,
      fraternalRecordId: record.id,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    } as ParamasonicEntityMember;
    await deps.paramasonicEntityMemberRepository.create(entry);
  }

  const cargos =
    entry.cargo && !record.cargos.includes(entry.cargo)
      ? [...record.cargos, entry.cargo]
      : record.cargos;
  const nextRecord: PersonFraternalRecord = {
    ...record,
    cargos,
    dataIniciacao: record.dataIniciacao ?? entry.dataIngresso,
    paramasonicEntityId: entity.id,
    paramasonicEntityMemberId: entry.id,
    ...actor,
  };
  const nextEntry: ParamasonicEntityMember = {
    ...entry,
    cargo: entry.cargo ?? record.cargos[0] ?? null,
    dataIngresso: entry.dataIngresso ?? record.dataIniciacao,
    fraternalRecordId: record.id,
    ...actor,
  };

  if (
    record.paramasonicEntityId !== nextRecord.paramasonicEntityId ||
    record.paramasonicEntityMemberId !== nextRecord.paramasonicEntityMemberId ||
    record.cargos !== cargos ||
    record.dataIniciacao !== nextRecord.dataIniciacao
  ) {
    await deps.personFraternalRecordRepository.update(nextRecord);
  }
  if (
    entry.fraternalRecordId !== nextEntry.fraternalRecordId ||
    entry.cargo !== nextEntry.cargo ||
    entry.dataIngresso !== nextEntry.dataIngresso
  ) {
    await deps.paramasonicEntityMemberRepository.update(nextEntry);
  }
  return { record: nextRecord, entry: nextEntry };
}
