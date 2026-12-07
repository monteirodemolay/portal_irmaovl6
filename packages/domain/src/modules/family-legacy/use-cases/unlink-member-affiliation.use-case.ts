import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { NotFoundError, err, ok, type Result } from '../../../shared/result';
import type { IParamasonicEntityMemberRepository } from '../repositories/paramasonic-entity-member.repository';
import type { IPersonFraternalRecordRepository } from '../repositories/person-fraternal-record.repository';
import { unlinkMemberAffiliation } from '../lib/sync-member-affiliation';

export interface UnlinkMemberAffiliationDeps {
  personFraternalRecordRepository: IPersonFraternalRecordRepository;
  paramasonicEntityMemberRepository: IParamasonicEntityMemberRepository;
  clock: IClock;
}

/** Desfaz a ligação entre a afiliação do Irmão e o cadastro na entidade; os dois registros permanecem. */
export class UnlinkMemberAffiliationUseCase {
  constructor(private readonly deps: UnlinkMemberAffiliationDeps) {}

  async execute(ctx: AuthContext, recordId: string): Promise<Result<null>> {
    requirePermission(ctx, 'paramasonicEntity:manage');
    const record = await this.deps.personFraternalRecordRepository.findById(recordId);
    if (!record || record.tenantId !== ctx.tenantId || record.deletedAt) {
      return err(new NotFoundError('PersonFraternalRecord', recordId));
    }
    await unlinkMemberAffiliation(this.deps, { ctx, now: this.deps.clock.now(), record });
    return ok(null);
  }
}
