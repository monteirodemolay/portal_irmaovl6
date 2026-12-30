import type { FamilyPersonRefKind } from '@vl6/shared';
import { hasPermission, type AuthContext } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  err,
  ok,
  type Result,
} from '../../../shared/result';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { FamilyPerson } from '../entities/family-person.entity';
import type { IFamilyPersonRepository } from '../repositories/family-person.repository';

export interface DecideFamilyPersonLinkDeps {
  familyPersonRepository: IFamilyPersonRepository;
  memberRepository: IMemberRepository;
  clock: IClock;
}

/** `mesma`: é a mesma pessoa; `diferente`: só tem o mesmo nome; `desfazer`: volta a perguntar. */
export type DecisaoDeElo = 'mesma' | 'diferente' | 'desfazer';

/**
 * Elo de ligação entre cadastros com nome parecido (30/12/2026). Nada é
 * juntado nem apagado: a pessoa ganha um elo com o cadastro de um Irmão
 * (`linkedMemberId`) ou com a mesma pessoa cadastrada por outra família
 * (`mesmaPessoaIds`, nos dois lados). Quem decide: a Secretaria
 * (`member:update`), em qualquer caso; o Irmão que cadastrou a pessoa, entre
 * familiares; e o próprio Irmão apontado, quando o elo é com ele. Dizer que
 * alguém é outro Irmão sem ele ou a Secretaria confirmar não é permitido.
 */
export class DecideFamilyPersonLinkUseCase {
  constructor(private readonly deps: DecideFamilyPersonLinkDeps) {}

  async execute(
    ctx: AuthContext,
    actingMemberId: string | null,
    personId: string,
    outro: { kind: FamilyPersonRefKind; id: string },
    decisao: DecisaoDeElo,
  ): Promise<Result<FamilyPerson>> {
    const person = await this.deps.familyPersonRepository.findById(personId);
    if (!person || person.tenantId !== ctx.tenantId || person.deletedAt) {
      return err(new NotFoundError('FamilyPerson', personId));
    }
    if (outro.kind === 'familyPerson' && outro.id === personId) {
      return err(new ConflictError('Escolha outro cadastro.'));
    }

    const secretaria = hasPermission(ctx, 'member:update');
    const gerencia = person.managedByMemberId === actingMemberId;
    const ref = `${outro.kind}:${outro.id}`;
    const now = this.deps.clock.now();
    const sem = (lista: string[] | undefined, valor: string) =>
      (lista ?? []).filter((v) => v !== valor);

    if (outro.kind === 'member') {
      const member = await this.deps.memberRepository.findById(outro.id);
      if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
        return err(new NotFoundError('Member', outro.id));
      }
      const souEu = outro.id === actingMemberId;
      if (!secretaria && !souEu && !(gerencia && decisao !== 'mesma')) {
        return err(new ForbiddenError('familyLegacy:link-not-allowed'));
      }
      const updated: FamilyPerson = {
        ...person,
        linkedMemberId:
          decisao === 'mesma'
            ? outro.id
            : person.linkedMemberId === outro.id
              ? null
              : person.linkedMemberId,
        homonimosDescartados: [
          ...sem(person.homonimosDescartados, ref),
          ...(decisao === 'diferente' ? [ref] : []),
        ],
        updatedAt: now,
        updatedBy: ctx.uid,
      };
      await this.deps.familyPersonRepository.update(updated);
      return ok(updated);
    }

    const other = await this.deps.familyPersonRepository.findById(outro.id);
    if (!other || other.tenantId !== ctx.tenantId || other.deletedAt) {
      return err(new NotFoundError('FamilyPerson', outro.id));
    }
    if (!secretaria && !gerencia && other.managedByMemberId !== actingMemberId) {
      return err(new ForbiddenError('familyLegacy:link-not-allowed'));
    }
    const aplicar = (alvo: FamilyPerson, outroId: string): FamilyPerson => ({
      ...alvo,
      mesmaPessoaIds: [
        ...sem(alvo.mesmaPessoaIds, outroId),
        ...(decisao === 'mesma' ? [outroId] : []),
      ],
      homonimosDescartados: [
        ...sem(alvo.homonimosDescartados, `familyPerson:${outroId}`),
        ...(decisao === 'diferente' ? [`familyPerson:${outroId}`] : []),
      ],
      updatedAt: now,
      updatedBy: ctx.uid,
    });
    const updated = aplicar(person, other.id);
    await this.deps.familyPersonRepository.update(updated);
    await this.deps.familyPersonRepository.update(aplicar(other, person.id));
    return ok(updated);
  }
}
