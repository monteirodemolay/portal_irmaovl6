import type { FamilyDisplayGroup, FamilyVisibilityLevel, PersonLifeStatus } from '@vl6/shared';
import {
  classifyFamilyDisplayGroup,
  FRATERNAL_AFFILIATION_LABELS,
  genderizeKinshipLabel,
  type FamilyPersonSexo,
} from '@vl6/shared';
import type { IFamilyPersonRepository } from '../../family-legacy/repositories/family-person.repository';
import type { IFamilyRelationshipRepository } from '../../family-legacy/repositories/family-relationship.repository';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { IPersonFraternalRecordRepository } from '../../family-legacy/repositories/person-fraternal-record.repository';
import {
  deriveKinships,
  type FamilyRef,
  type RelationshipEdge,
} from '../../family-legacy/services/derive-kinships';

export interface PublicFamiliaLegadoItemDTO {
  key: string;
  kind: 'member' | 'familyPerson';
  id: string;
  nomeCompleto: string;
  fotoUrl: string | null;
  parentesco: string;
  lifeStatus: PersonLifeStatus | null;
  /**
   * Aniversário natalício — só preenchido pra `familyPerson` (familiar sem
   * cadastro de `Member`). Um familiar `kind === 'member'` nunca expõe essa
   * data aqui, mesmo tratamento de privacidade já dado a
   * `Member.dataNascimento` no resto do perfil público — nunca sai do
   * registro institucional do próprio Irmão. Usado só pra ordenar a lista
   * pelo próximo aniversário a acontecer (pedido do Administrador).
   */
  dataNascimento: Date | null;
  /**
   * `true` quando a pessoa é Maçom — sempre `true` pra `kind === 'member'`
   * (Irmão cadastrado no Portal); pra `familyPerson`, checa se existe algum
   * `PersonFraternalRecord` com `affiliationKind === 'mason'` e visível
   * publicamente (um familiar pode ter vínculo com outra ordem
   * paramaçônica — DeMolay, Filhas de Jó etc. — sem ser Maçom).
   */
  isMacom: boolean;
  /** Geração em relação ao titular (avós -2, pais -1, irmãos e cônjuge 0, filhos 1). */
  geracao: number;
  /**
   * Laço com outro Irmão (21/12/2026): `informado` até o Irmão citado
   * confirmar, `confirmado` depois. `null` quando o laço não envolve outro
   * Irmão (não precisa de confirmação).
   */
  confirmacao: 'informado' | 'confirmado' | null;
  /** Nome de quem cadastrou, para a marca "Informado por". */
  informadoPor: string | null;
  sexo: FamilyPersonSexo | null;
  cidade: string | null;
  dataFalecimento: Date | null;
  /** Vínculo maçônico ou paramaçônico visível, já em texto ("Maçonaria · Estrela do Sul nº 3"). */
  vinculoFraterno: string | null;
}

export type PublicFamiliaLegadoDTO = Partial<Record<FamilyDisplayGroup, PublicFamiliaLegadoItemDTO[]>>;

const PUBLIC_VISIBILITY_LEVELS: readonly FamilyVisibilityLevel[] = ['members', 'archive'];
const DECLARED_KINDS = new Set(['declared_kinship', 'guardian_of', 'step_parent_of']);

/**
 * `deriveKinships` não sabe o gênero de quem está do outro lado do
 * parentesco (não existe campo gênero em `Member`/`FamilyPerson`), por isso
 * seus rótulos são sempre no par ("Filho ou filha", "Avô ou avó",
 * "Padrasto ou madrasta de"...). Mas um `kind === 'member'` é sempre um
 * Maçom regular — jurisdição masculina — o mesmo fato que já torna
 * `isMacom` incondicional pra esse `kind` logo abaixo. Aqui usamos essa
 * mesma certeza pra masculinizar o rótulo só na exibição, sem precisar de
 * um campo de gênero novo: "Filho ou filha" → "Filho", "Enteado(a) de" →
 * "Enteado de".
 */
export function masculinizeKinshipLabel(label: string): string {
  return label
    .replace(/\(a\)/gi, '')
    .replace(/\s+ou\s+\S+/i, '')
    .trim();
}

export interface BuildPublicFamiliaLegadoDeps {
  familyRelationshipRepository: IFamilyRelationshipRepository;
  familyPersonRepository: IFamilyPersonRepository;
  memberRepository: IMemberRepository;
  personFraternalRecordRepository: IPersonFraternalRecordRepository;
}

/**
 * Recorte "para terceiros" da rede de Família e Legado — ao contrário de
 * `loadOwnerFamilyNetworkDTO` (visão própria, sem filtro), aqui só entra o
 * que o próprio Irmão (ou quem cadastrou o familiar) marcou como visível pra
 * `'members'` ou `'archive'` (`FAMILY_VISIBILITY_LEVELS`, `@vl6/shared`) —
 * `'private'`/`'administration'` nunca aparecem no perfil público da
 * Central. Um parentesco derivado (ex.: avô) só entra se TODA a cadeia de
 * relações que o gerou for visível — um elo privado no meio quebra a
 * derivação pra fins de exibição pública, mesmo que as pontas sejam
 * visíveis. Vive no pacote de domínio (não em `apps/web`) porque
 * `GetPublicMemberProfileUseCase` só recebe repositórios como dependência.
 */
export async function buildPublicFamiliaLegado(
  deps: BuildPublicFamiliaLegadoDeps,
  tenantId: string,
  targetMemberId: string,
): Promise<PublicFamiliaLegadoDTO | null> {
  const allRelations = await deps.familyRelationshipRepository.listByTenant(tenantId);
  const activeRelations = allRelations.filter(
    (relation) =>
      !relation.deletedAt &&
      relation.confirmationStatus !== 'declined' &&
      relation.relationKind !== 'sponsor_of',
  );
  const relationshipById = new Map(activeRelations.map((r) => [r.id, r]));

  const anchor: FamilyRef = { kind: 'member', id: targetMemberId };
  const edges: RelationshipEdge[] = activeRelations.map((relation) => ({
    id: relation.id,
    from: { kind: relation.fromKind, id: relation.fromId },
    to: { kind: relation.toKind, id: relation.toId },
    relationKind: relation.relationKind,
    parentRole: relation.parentRole,
    childRole: relation.childRole,
  }));
  const derivedKinships = deriveKinships(anchor, edges);

  type Entry = { ref: FamilyRef; label: string; generation: number; pathIds: string[] };
  const visibleEntries: Entry[] = [];

  for (const kinship of derivedKinships) {
    const chainVisible = kinship.pathRelationshipIds.every((id) => {
      const relation = relationshipById.get(id);
      return relation && PUBLIC_VISIBILITY_LEVELS.includes(relation.visibility);
    });
    if (chainVisible) {
      visibleEntries.push({
        ref: kinship.person,
        label: kinship.label,
        generation: kinship.generation,
        pathIds: kinship.pathRelationshipIds,
      });
    }
  }

  // Vínculos declarados/responsável/padrasto direto no titular não passam
  // por `deriveKinships` (não são propagáveis pela cadeia) — mesmo recorte
  // de `loadOwnerFamilyNetworkDTO`, só que filtrado por visibilidade aqui.
  const directRelations = activeRelations.filter(
    (relation) =>
      DECLARED_KINDS.has(relation.relationKind) &&
      PUBLIC_VISIBILITY_LEVELS.includes(relation.visibility) &&
      ((relation.fromKind === 'member' && relation.fromId === targetMemberId) ||
        (relation.toKind === 'member' && relation.toId === targetMemberId)),
  );
  for (const relation of directRelations) {
    const isFrom = relation.fromKind === 'member' && relation.fromId === targetMemberId;
    const other: FamilyRef = isFrom
      ? { kind: relation.toKind, id: relation.toId }
      : { kind: relation.fromKind, id: relation.fromId };
    const label =
      relation.relationKind === 'declared_kinship'
        ? (relation.declaredLabel ?? 'Parentesco declarado')
        : relation.relationKind === 'guardian_of'
          ? isFrom
            ? 'Sob responsabilidade de'
            : 'Responsável por'
          : isFrom
            ? 'Padrasto ou madrasta de'
            : 'Enteado(a) de';
    visibleEntries.push({ ref: other, label, generation: 0, pathIds: [relation.id] });
  }

  if (visibleEntries.length === 0) return null;

  const familyPersonIds = [
    ...new Set(visibleEntries.filter((e) => e.ref.kind === 'familyPerson').map((e) => e.ref.id)),
  ];
  const memberIds = [
    ...new Set(visibleEntries.filter((e) => e.ref.kind === 'member').map((e) => e.ref.id)),
  ];
  const [familyPersons, resolvedMembers, fraternalRecordsByPersonId] = await Promise.all([
    familyPersonIds.length > 0
      ? deps.familyPersonRepository.listByIds(tenantId, familyPersonIds)
      : Promise.resolve([]),
    Promise.all(memberIds.map((id) => deps.memberRepository.findById(id))),
    Promise.all(
      familyPersonIds.map(async (id) => {
        const records = await deps.personFraternalRecordRepository.listByPerson(
          tenantId,
          'familyPerson',
          id,
        );
        return [id, records] as const;
      }),
    ),
  ]);
  const familyPersonById = new Map(familyPersons.map((p) => [p.id, p]));
  const memberById = new Map(
    resolvedMembers.filter((m): m is NonNullable<typeof m> => m !== null).map((m) => [m.id, m]),
  );
  const fraternalRecordsById = new Map(fraternalRecordsByPersonId);
  // Só considera Maçom quando existe um registro de afiliação
  // `affiliationKind === 'mason'` (não qualquer vínculo paramaçônico —
  // DeMolay/Filhas de Jó/Estrela do Oriente também usam `has_affiliation`)
  // que o próprio familiar (ou quem o cadastrou) marcou visível publicamente.
  const isFamilyPersonMacom = (id: string) =>
    (fraternalRecordsById.get(id) ?? []).some(
      (record) =>
        record.affiliationKind === 'mason' && PUBLIC_VISIBILITY_LEVELS.includes(record.visibility),
    );

  const vinculoFraternoDe = (id: string): string | null => {
    const record = (fraternalRecordsById.get(id) ?? []).find(
      (r) => !r.deletedAt && PUBLIC_VISIBILITY_LEVELS.includes(r.visibility),
    );
    if (!record) return null;
    const unidade = [record.unidadeNome ?? record.organizacaoNome, record.unidadeNumero ? `nº ${record.unidadeNumero}` : null]
      .filter(Boolean)
      .join(' ');
    return [FRATERNAL_AFFILIATION_LABELS[record.affiliationKind], unidade || null].filter(Boolean).join(' · ');
  };

  // "Informado por": nome de quem cadastrou um laço entre Irmãos ainda não
  // confirmado. `createdBy` é o uid do usuário; resolve uma vez por uid.
  const creatorUids = new Set<string>();
  for (const entry of visibleEntries) {
    for (const id of entry.pathIds) {
      const relation = relationshipById.get(id);
      if (relation?.confirmationStatus === 'pending' && relation.createdBy) creatorUids.add(relation.createdBy);
    }
  }
  const creatorNameByUid = new Map<string, string>();
  await Promise.all(
    [...creatorUids].map(async (uid) => {
      const creator = await deps.memberRepository.findByUserId(tenantId, uid).catch(() => null);
      if (creator) creatorNameByUid.set(uid, creator.nomeCompleto.split(/\s+/)[0] ?? creator.nomeCompleto);
    }),
  );
  const confirmacaoDe = (entry: Entry): { confirmacao: 'informado' | 'confirmado' | null; informadoPor: string | null } => {
    const relations = entry.pathIds.map((id) => relationshipById.get(id)).filter((r) => r !== undefined);
    const pendente = relations.find((r) => r.confirmationStatus === 'pending');
    if (pendente) {
      return { confirmacao: 'informado', informadoPor: creatorNameByUid.get(pendente.createdBy) ?? null };
    }
    if (relations.some((r) => r.confirmationStatus === 'confirmed')) {
      return { confirmacao: 'confirmado', informadoPor: null };
    }
    return { confirmacao: null, informadoPor: null };
  };

  const groups: PublicFamiliaLegadoDTO = {};
  for (const entry of visibleEntries) {
    // Uma pessoa marcada como `familyPerson` com o próprio registro fora de
    // `'members'`/`'archive'` nunca aparece, mesmo que a aresta que a liga
    // ao titular esteja visível — visibilidade em dobro (aresta + pessoa).
    const familyPerson = entry.ref.kind === 'familyPerson' ? familyPersonById.get(entry.ref.id) : null;
    if (entry.ref.kind === 'familyPerson') {
      if (!familyPerson || !PUBLIC_VISIBILITY_LEVELS.includes(familyPerson.visibility)) continue;
      // Menor de idade só aparece para o próprio Irmão e a Administração.
      if (familyPerson.menorDeIdade) continue;
    }
    const member = entry.ref.kind === 'member' ? memberById.get(entry.ref.id) : null;
    if (entry.ref.kind === 'member' && !member) continue;

    const displayName = member?.nomeCompleto ?? familyPerson?.nomeCompleto ?? 'Familiar sem dados cadastrados';
    const group = classifyFamilyDisplayGroup(entry.label);
    const item: PublicFamiliaLegadoItemDTO = {
      key: `${entry.ref.kind}:${entry.ref.id}`,
      kind: entry.ref.kind,
      id: entry.ref.id,
      nomeCompleto: displayName,
      fotoUrl: member?.fotoUrl ?? familyPerson?.fotoUrl ?? null,
      parentesco:
        entry.ref.kind === 'member'
          ? masculinizeKinshipLabel(entry.label)
          : genderizeKinshipLabel(entry.label, familyPerson?.sexo ?? null),
      lifeStatus: familyPerson?.lifeStatus ?? null,
      dataNascimento: familyPerson?.dataNascimento ?? null,
      isMacom: entry.ref.kind === 'member' ? true : isFamilyPersonMacom(entry.ref.id),
      geracao: entry.generation,
      ...confirmacaoDe(entry),
      sexo: entry.ref.kind === 'member' ? 'masculino' : (familyPerson?.sexo ?? null),
      cidade: familyPerson?.cidade ?? null,
      dataFalecimento: familyPerson?.dataFalecimento ?? null,
      vinculoFraterno: entry.ref.kind === 'familyPerson' ? vinculoFraternoDe(entry.ref.id) : null,
    };
    (groups[group] ??= []).push(item);
  }

  return Object.keys(groups).length > 0 ? groups : null;
}

export interface FiliacaoMaconicaItemDTO {
  memberId: string;
  nomeCompleto: string;
  fotoUrl: string | null;
  confirmacao: 'informado' | 'confirmado';
  informadoPor: string | null;
  desde: Date | null;
}

export interface FiliacaoMaconicaDTO {
  padrinhos: FiliacaoMaconicaItemDTO[];
  afilhados: FiliacaoMaconicaItemDTO[];
}

/**
 * Filiação maçônica (21/12/2026): padrinho que apresentou o Irmão e os
 * afilhados dele, laço `sponsor_of` entre dois Irmãos. Segue a mesma regra
 * dos laços de família entre Irmãos (vale na hora como "informado", o
 * citado confirma ou exclui), mas não depende da escolha de mostrar a
 * família: é registro maçônico.
 */
export async function buildFiliacaoMaconica(
  deps: Pick<BuildPublicFamiliaLegadoDeps, 'familyRelationshipRepository' | 'memberRepository'>,
  tenantId: string,
  targetMemberId: string,
): Promise<FiliacaoMaconicaDTO | null> {
  const relations = (
    await deps.familyRelationshipRepository.listByEndpoint(tenantId, 'member', targetMemberId)
  ).filter(
    (r) =>
      !r.deletedAt &&
      r.relationKind === 'sponsor_of' &&
      r.confirmationStatus !== 'declined' &&
      r.fromKind === 'member' &&
      r.toKind === 'member',
  );
  if (relations.length === 0) return null;
  const result: FiliacaoMaconicaDTO = { padrinhos: [], afilhados: [] };
  for (const relation of relations) {
    const souPadrinho = relation.fromId === targetMemberId;
    const otherId = souPadrinho ? relation.toId : relation.fromId;
    const [other, creator] = await Promise.all([
      deps.memberRepository.findById(otherId),
      relation.confirmationStatus === 'pending' && relation.createdBy
        ? deps.memberRepository.findByUserId(tenantId, relation.createdBy).catch(() => null)
        : Promise.resolve(null),
    ]);
    if (!other) continue;
    const item: FiliacaoMaconicaItemDTO = {
      memberId: other.id,
      nomeCompleto: other.nomeCompleto,
      fotoUrl: other.fotoUrl ?? null,
      confirmacao: relation.confirmationStatus === 'confirmed' ? 'confirmado' : 'informado',
      informadoPor: creator ? (creator.nomeCompleto.split(/\s+/)[0] ?? creator.nomeCompleto) : null,
      desde: souPadrinho ? (other.dataIniciacao ?? null) : null,
    };
    (souPadrinho ? result.afilhados : result.padrinhos).push(item);
  }
  return result.padrinhos.length + result.afilhados.length > 0 ? result : null;
}
