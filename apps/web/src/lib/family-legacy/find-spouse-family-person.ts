import 'server-only';
import type { FamilyPerson, FamilyRelationship } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';

/**
 * Cunhada (cônjuge ou companheira do Irmão) gravada em Família e Legado:
 * primeiro vínculo ativo `spouse_of` ou `partner_of` em que a outra ponta é
 * um `FamilyPerson` gerenciado pelo próprio Irmão. Cadastrar uma vez,
 * relacionar sempre: o Editar perfil e o Meu perfil usam este mesmo
 * registro, sem cópia de foto no cadastro do Irmão.
 */
export async function findSpouseFamilyPerson(
  container: ServerContainer,
  tenantId: string,
  memberId: string,
): Promise<FamilyPerson | null> {
  return (await findSpouseLink(container, tenantId, memberId))?.person ?? null;
}

/** Mesma busca, devolvendo também o vínculo (a visibilidade da cunhada no perfil mora nele). */
export async function findSpouseLink(
  container: ServerContainer,
  tenantId: string,
  memberId: string,
): Promise<{ person: FamilyPerson; relation: FamilyRelationship } | null> {
  const relations = await container.repositories.familyRelationship.listByEndpoint(
    tenantId,
    'member',
    memberId,
  );
  for (const relation of relations) {
    if (relation.deletedAt) continue;
    if (relation.relationKind !== 'spouse_of' && relation.relationKind !== 'partner_of') continue;
    const other =
      relation.fromKind === 'member' && relation.fromId === memberId
        ? { kind: relation.toKind, id: relation.toId }
        : { kind: relation.fromKind, id: relation.fromId };
    if (other.kind !== 'familyPerson') continue;
    const person = await container.repositories.familyPerson.findById(other.id);
    if (!person || person.deletedAt || person.tenantId !== tenantId) continue;
    if (person.managedByMemberId !== memberId) continue;
    return { person, relation };
  }
  return null;
}
