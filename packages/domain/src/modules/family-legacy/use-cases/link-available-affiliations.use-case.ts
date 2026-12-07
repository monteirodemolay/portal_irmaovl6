import { normalizeNameForSearch } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import { ok, type Result } from '../../../shared/result';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { IParamasonicEntityRepository } from '../repositories/paramasonic-entity.repository';
import type { IParamasonicEntityMemberRepository } from '../repositories/paramasonic-entity-member.repository';
import type { IPersonFraternalRecordRepository } from '../repositories/person-fraternal-record.repository';
import { syncMemberAffiliation } from '../lib/sync-member-affiliation';

export interface LinkAvailableAffiliationsDeps {
  personFraternalRecordRepository: IPersonFraternalRecordRepository;
  paramasonicEntityMemberRepository: IParamasonicEntityMemberRepository;
  paramasonicEntityRepository: IParamasonicEntityRepository;
  memberRepository: IMemberRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

export interface LinkAvailableAffiliationsResult {
  vinculadas: number;
  jaVinculadas: number;
  semEntidade: number;
}

/**
 * Liga, de uma vez, as afiliações paramaçônicas de Irmãos que já existem em
 * Família e Legado às entidades cadastradas: casa por tipo e nome da
 * organização (ou pela entidade já indicada no registro) e cria o integrante
 * que faltar. Integrantes que são Irmãos sem afiliação própria não são
 * alterados, porque podem ser apenas apoio (ex.: Maçom/Tio do Conselho
 * Consultivo). Seguro rodar mais de uma vez.
 */
export class LinkAvailableAffiliationsUseCase {
  constructor(private readonly deps: LinkAvailableAffiliationsDeps) {}

  async execute(ctx: AuthContext): Promise<Result<LinkAvailableAffiliationsResult>> {
    requirePermission(ctx, 'paramasonicEntity:manage');

    const [records, entities] = await Promise.all([
      this.deps.personFraternalRecordRepository.listByTenant(ctx.tenantId),
      this.deps.paramasonicEntityRepository.listByTenant(ctx.tenantId),
    ]);
    const now = this.deps.clock.now();
    const result: LinkAvailableAffiliationsResult = {
      vinculadas: 0,
      jaVinculadas: 0,
      semEntidade: 0,
    };

    for (const record of records) {
      if (record.personKind !== 'member' || record.affiliationKind === 'mason') continue;
      if (record.paramasonicEntityMemberId) {
        result.jaVinculadas += 1;
        continue;
      }
      const name = record.organizacaoNome ? normalizeNameForSearch(record.organizacaoNome) : null;
      const entity = entities.find(
        (e) =>
          e.kind === record.affiliationKind &&
          (e.id === record.paramasonicEntityId ||
            (name !== null && normalizeNameForSearch(e.name) === name)),
      );
      if (!entity) {
        result.semEntidade += 1;
        continue;
      }
      const member = await this.deps.memberRepository.findById(record.personId);
      if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) continue;
      await syncMemberAffiliation(
        {
          personFraternalRecordRepository: this.deps.personFraternalRecordRepository,
          paramasonicEntityMemberRepository: this.deps.paramasonicEntityMemberRepository,
          idGenerator: this.deps.idGenerator,
        },
        {
          ctx,
          member,
          entity,
          now,
          record,
          sourceDescription: 'Vinculado em lote pela Administração.',
        },
      );
      result.vinculadas += 1;
    }
    return ok(result);
  }
}
