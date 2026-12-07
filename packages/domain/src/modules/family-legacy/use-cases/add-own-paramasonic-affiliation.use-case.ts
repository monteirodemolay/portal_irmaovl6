import { normalizeNameForSearch } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  err,
  ok,
  type Result,
} from '../../../shared/result';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { IParamasonicEntityRepository } from '../repositories/paramasonic-entity.repository';
import type { IParamasonicEntityMemberRepository } from '../repositories/paramasonic-entity-member.repository';
import type { IPersonFraternalRecordRepository } from '../repositories/person-fraternal-record.repository';
import {
  syncMemberAffiliation,
  type SyncMemberAffiliationResult,
} from '../lib/sync-member-affiliation';

export interface AddOwnParamasonicAffiliationInput {
  entityId: string;
  cargo: string | null;
  dataIngresso: Date | null;
}

export interface AddOwnParamasonicAffiliationDeps {
  personFraternalRecordRepository: IPersonFraternalRecordRepository;
  paramasonicEntityMemberRepository: IParamasonicEntityMemberRepository;
  paramasonicEntityRepository: IParamasonicEntityRepository;
  memberRepository: IMemberRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

/**
 * O próprio Irmão inclui a sua afiliação a uma entidade paramaçônica da Loja.
 * Não exige permissão especial: basta ser Maçom ativo da Loja e ainda não ter
 * essa afiliação. A afiliação nasce já ligada ao cadastro da entidade, e passa
 * a aparecer na trajetória dele e na lista de integrantes.
 */
export class AddOwnParamasonicAffiliationUseCase {
  constructor(private readonly deps: AddOwnParamasonicAffiliationDeps) {}

  async execute(
    ctx: AuthContext,
    actingMemberId: string,
    input: AddOwnParamasonicAffiliationInput,
  ): Promise<Result<SyncMemberAffiliationResult>> {
    const member = await this.deps.memberRepository.findById(actingMemberId);
    if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
      return err(new NotFoundError('Member', actingMemberId));
    }
    if (member.situacao !== 'ativo') {
      return err(
        new ForbiddenError('Somente Maçom ativo da Loja pode incluir uma afiliação paramaçônica.'),
      );
    }

    const entity = await this.deps.paramasonicEntityRepository.findById(input.entityId);
    if (!entity || entity.tenantId !== ctx.tenantId || entity.deletedAt) {
      return err(new NotFoundError('ParamasonicEntity', input.entityId));
    }

    const [records, entries] = await Promise.all([
      this.deps.personFraternalRecordRepository.listByPerson(ctx.tenantId, 'member', member.id),
      this.deps.paramasonicEntityMemberRepository.listByEntity(ctx.tenantId, entity.id),
    ]);
    const entityName = normalizeNameForSearch(entity.name);
    const alreadyRecord = records.some(
      (r) =>
        r.affiliationKind === entity.kind &&
        (r.paramasonicEntityId === entity.id ||
          (r.organizacaoNome !== null && normalizeNameForSearch(r.organizacaoNome) === entityName)),
    );
    const alreadyEntry = entries.some((e) => e.memberId === member.id && e.fraternalRecordId);
    if (alreadyRecord || alreadyEntry) {
      return err(new ValidationError('Você já possui esta afiliação.'));
    }

    const result = await syncMemberAffiliation(
      {
        personFraternalRecordRepository: this.deps.personFraternalRecordRepository,
        paramasonicEntityMemberRepository: this.deps.paramasonicEntityMemberRepository,
        idGenerator: this.deps.idGenerator,
      },
      {
        ctx,
        member,
        entity,
        now: this.deps.clock.now(),
        seed: { cargo: input.cargo?.trim() || null, dataIngresso: input.dataIngresso },
        sourceDescription: 'Informado pelo próprio Irmão.',
      },
    );
    return ok(result);
  }
}
