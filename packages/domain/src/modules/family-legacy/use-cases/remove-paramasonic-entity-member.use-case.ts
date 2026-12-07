import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { err, NotFoundError, ok, type Result } from '../../../shared/result';
import type { IParamasonicEntityMemberRepository } from '../repositories/paramasonic-entity-member.repository';
import type { IPersonFraternalRecordRepository } from '../repositories/person-fraternal-record.repository';
import { unlinkMemberAffiliation } from '../lib/sync-member-affiliation';

export interface RemoveParamasonicEntityMemberDeps {
  paramasonicEntityMemberRepository: IParamasonicEntityMemberRepository;
  /** Opcional: quando informado, a afiliação do Irmão ligada ao integrante é desvinculada (nunca apagada). */
  personFraternalRecordRepository?: IPersonFraternalRecordRepository;
  clock: IClock;
}

/** Remove (soft delete) um integrante cadastrado por engano — nunca exclusão física. */
export class RemoveParamasonicEntityMemberUseCase {
  constructor(private readonly deps: RemoveParamasonicEntityMemberDeps) {}

  async execute(ctx: AuthContext, memberEntryId: string): Promise<Result<null>> {
    requirePermission(ctx, 'paramasonicEntity:manage');

    const existing = await this.deps.paramasonicEntityMemberRepository.findById(memberEntryId);
    if (!existing || existing.tenantId !== ctx.tenantId || existing.deletedAt) {
      return err(new NotFoundError('ParamasonicEntityMember', memberEntryId));
    }

    if (existing.fraternalRecordId && this.deps.personFraternalRecordRepository) {
      await unlinkMemberAffiliation(
        {
          personFraternalRecordRepository: this.deps.personFraternalRecordRepository,
          paramasonicEntityMemberRepository: this.deps.paramasonicEntityMemberRepository,
        },
        { ctx, now: this.deps.clock.now(), entry: existing },
      );
    }
    await this.deps.paramasonicEntityMemberRepository.softDelete(
      memberEntryId,
      this.deps.clock.now(),
      ctx.uid,
    );
    return ok(null);
  }
}
