import type { AuthContext } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { ForbiddenError, NotFoundError, err, ok, type Result } from '../../../shared/result';
import type { IFamilyPersonRepository } from '../repositories/family-person.repository';
import type { IFamilyRelationshipRepository } from '../repositories/family-relationship.repository';

export interface SoftDeleteFamilyRelationshipDeps {
  familyRelationshipRepository: IFamilyRelationshipRepository;
  familyPersonRepository: IFamilyPersonRepository;
  clock: IClock;
}

export type SoftDeleteFamilyRelationshipOutcome = 'removed' | 'declined';

/**
 * "Excluir laço" do Legado da família (regra aprovada por Luís em 21/12/2026):
 *
 * - quem cadastrou, o Irmão que é ponta do laço e quem gerencia o familiar
 *   de fora podem excluir a qualquer momento;
 * - quando o Irmão CITADO (ponta `member` que não cadastrou) exclui um laço
 *   entre dois Irmãos, o registro fica guardado como `declined`: some dos
 *   perfis e quem cadastrou não consegue colocar o mesmo laço de novo;
 * - `asSecretaria` (Gestão, com `member:update`) remove qualquer laço, até
 *   um recusado, o que libera um novo cadastro.
 */
export class SoftDeleteFamilyRelationshipUseCase {
  constructor(private readonly deps: SoftDeleteFamilyRelationshipDeps) {}

  async execute(
    ctx: AuthContext,
    actingMemberId: string | null,
    relationshipId: string,
    options: { asSecretaria?: boolean } = {},
  ): Promise<Result<SoftDeleteFamilyRelationshipOutcome>> {
    const relation = await this.deps.familyRelationshipRepository.findById(relationshipId);
    if (!relation || relation.tenantId !== ctx.tenantId || relation.deletedAt) {
      return err(new NotFoundError('FamilyRelationship', relationshipId));
    }

    const isMemberEndpoint =
      actingMemberId !== null &&
      ((relation.fromKind === 'member' && relation.fromId === actingMemberId) ||
        (relation.toKind === 'member' && relation.toId === actingMemberId));
    const isCreator = relation.createdBy === ctx.uid;
    let managesFamilyPerson = false;
    if (actingMemberId !== null && !isMemberEndpoint && !isCreator) {
      for (const [kind, id] of [
        [relation.fromKind, relation.fromId],
        [relation.toKind, relation.toId],
      ] as const) {
        if (kind !== 'familyPerson') continue;
        const person = await this.deps.familyPersonRepository.findById(id);
        if (
          person &&
          person.tenantId === ctx.tenantId &&
          person.managedByMemberId === actingMemberId
        ) {
          managesFamilyPerson = true;
        }
      }
    }

    if (!options.asSecretaria && !isMemberEndpoint && !isCreator && !managesFamilyPerson) {
      return err(new ForbiddenError('familyLegacy:not-a-party'));
    }

    const now = this.deps.clock.now();
    const betweenMembers = relation.fromKind === 'member' && relation.toKind === 'member';
    if (!options.asSecretaria && betweenMembers && isMemberEndpoint && !isCreator) {
      await this.deps.familyRelationshipRepository.update({
        ...relation,
        confirmationStatus: 'declined',
        confirmedAt: now,
        confirmedBy: actingMemberId,
        updatedAt: now,
        updatedBy: ctx.uid,
      });
      return ok('declined');
    }

    await this.deps.familyRelationshipRepository.update({
      ...relation,
      deletedAt: now,
      status: 'archived',
      ativo: false,
      updatedAt: now,
      updatedBy: ctx.uid,
    });
    return ok('removed');
  }
}
