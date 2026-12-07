import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import { NotFoundError, ValidationError, err, ok, type Result } from '../../../shared/result';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { IParamasonicEntityRepository } from '../repositories/paramasonic-entity.repository';
import type { IParamasonicEntityMemberRepository } from '../repositories/paramasonic-entity-member.repository';
import type { IPersonFraternalRecordRepository } from '../repositories/person-fraternal-record.repository';
import {
  syncMemberAffiliation,
  type SyncMemberAffiliationResult,
} from '../lib/sync-member-affiliation';

export interface LinkMemberAffiliationToEntityInput {
  /** Afiliação do Irmão (`PersonFraternalRecord`) a vincular, ou `null` para criá-la a partir do integrante. */
  recordId?: string | null;
  /** Integrante já cadastrado na entidade, ou `null` para criá-lo a partir da afiliação. */
  entryId?: string | null;
  entityId: string;
  /** Obrigatório quando só a entidade é informada (sem `recordId` nem `entryId`). */
  memberId?: string | null;
}

export interface LinkMemberAffiliationToEntityDeps {
  personFraternalRecordRepository: IPersonFraternalRecordRepository;
  paramasonicEntityMemberRepository: IParamasonicEntityMemberRepository;
  paramasonicEntityRepository: IParamasonicEntityRepository;
  memberRepository: IMemberRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

/**
 * Vincula, nos dois sentidos, a afiliação paramaçônica de um Irmão ao seu
 * cadastro na entidade: depois disto ela aparece na trajetória dele e na lista
 * de integrantes da entidade, com cargo e data de ingresso iguais. Parte de
 * qualquer lado e cria o que faltar.
 */
export class LinkMemberAffiliationToEntityUseCase {
  constructor(private readonly deps: LinkMemberAffiliationToEntityDeps) {}

  async execute(
    ctx: AuthContext,
    input: LinkMemberAffiliationToEntityInput,
  ): Promise<Result<SyncMemberAffiliationResult>> {
    requirePermission(ctx, 'paramasonicEntity:manage');

    const entity = await this.deps.paramasonicEntityRepository.findById(input.entityId);
    if (!entity || entity.tenantId !== ctx.tenantId || entity.deletedAt) {
      return err(new NotFoundError('ParamasonicEntity', input.entityId));
    }

    const record = input.recordId
      ? await this.deps.personFraternalRecordRepository.findById(input.recordId)
      : null;
    if (input.recordId) {
      if (!record || record.tenantId !== ctx.tenantId || record.deletedAt) {
        return err(new NotFoundError('PersonFraternalRecord', input.recordId));
      }
      if (record.personKind !== 'member') {
        return err(
          new ValidationError('Só a afiliação de um Irmão pode ser vinculada à entidade.'),
        );
      }
      if (record.affiliationKind !== entity.kind) {
        return err(new ValidationError('A afiliação e a entidade são de tipos diferentes.'));
      }
    }

    const entry = input.entryId
      ? await this.deps.paramasonicEntityMemberRepository.findById(input.entryId)
      : null;
    if (input.entryId) {
      if (
        !entry ||
        entry.tenantId !== ctx.tenantId ||
        entry.deletedAt ||
        entry.entityId !== entity.id
      ) {
        return err(new NotFoundError('ParamasonicEntityMember', input.entryId));
      }
      if (!entry.memberId) {
        return err(
          new ValidationError('Só um integrante que é Irmão cadastrado pode ser vinculado.'),
        );
      }
    }

    const memberId = record?.personId ?? entry?.memberId ?? input.memberId ?? null;
    if (!memberId) return err(new ValidationError('Informe o Irmão.'));
    if (record && entry && record.personId !== entry.memberId) {
      return err(new ValidationError('A afiliação e o integrante são de Irmãos diferentes.'));
    }
    const member = await this.deps.memberRepository.findById(memberId);
    if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
      return err(new NotFoundError('Member', memberId));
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
        record,
        entry,
        sourceDescription: 'Vinculado pela Administração entre a trajetória do Irmão e a entidade.',
      },
    );
    return ok(result);
  }
}
