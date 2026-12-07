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
  /** Cargo e ingresso informados ao criar a afiliação do zero (inclusão pelo próprio Irmão). */
  seed?: { cargo: string | null; dataIngresso: Date | null };
  /**
   * Valores do integrante antes da edição. Quando informado, a mudança de cargo
   * e de ingresso se propaga ao registro do Irmão (troca o cargo antigo pelo
   * novo, em vez de só acrescentar), mantendo os dois lados iguais.
   */
  previous?: { cargo: string | null; dataIngresso: Date | null };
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
      dataIniciacao: entry?.dataIngresso ?? params.seed?.dataIngresso ?? null,
      dataElevacao: null,
      dataExaltacao: null,
      grau: null,
      cargos: entry?.cargo ? [entry.cargo] : params.seed?.cargo ? [params.seed.cargo] : [],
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

  const previousCargo = params.previous?.cargo ?? null;
  let cargos = record.cargos;
  if (params.previous && previousCargo !== entry.cargo) {
    cargos = cargos.filter((c) => c !== previousCargo);
  }
  if (entry.cargo && !cargos.includes(entry.cargo)) cargos = [...cargos, entry.cargo];
  const previousIngresso = params.previous?.dataIngresso ?? null;
  const ingressoChanged =
    Boolean(params.previous) &&
    (previousIngresso?.getTime() ?? null) !== (entry.dataIngresso?.getTime() ?? null);
  const nextRecord: PersonFraternalRecord = {
    ...record,
    cargos,
    dataIniciacao: ingressoChanged
      ? entry.dataIngresso
      : (record.dataIniciacao ?? entry.dataIngresso),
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
    record.cargos.join('|') !== cargos.join('|') ||
    record.dataIniciacao?.getTime() !== nextRecord.dataIniciacao?.getTime()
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

export interface UnlinkMemberAffiliationDeps {
  personFraternalRecordRepository: IPersonFraternalRecordRepository;
  paramasonicEntityMemberRepository: IParamasonicEntityMemberRepository;
}

/** Desfaz só a ligação entre os dois lados; nenhum dos dois registros é apagado. */
export async function unlinkMemberAffiliation(
  deps: UnlinkMemberAffiliationDeps,
  params: {
    ctx: AuthContext;
    now: Date;
    record?: PersonFraternalRecord | null;
    entry?: ParamasonicEntityMember | null;
  },
): Promise<void> {
  const actor = { updatedAt: params.now, updatedBy: params.ctx.uid };
  const record =
    params.record ??
    (params.entry?.fraternalRecordId
      ? await deps.personFraternalRecordRepository.findById(params.entry.fraternalRecordId)
      : null);
  const entry =
    params.entry ??
    (record?.paramasonicEntityMemberId
      ? await deps.paramasonicEntityMemberRepository.findById(record.paramasonicEntityMemberId)
      : null);
  if (record) {
    await deps.personFraternalRecordRepository.update({
      ...record,
      paramasonicEntityId: null,
      paramasonicEntityMemberId: null,
      ...actor,
    });
  }
  if (entry) {
    await deps.paramasonicEntityMemberRepository.update({
      ...entry,
      fraternalRecordId: null,
      ...actor,
    });
  }
}
