/**
 * Família e Legado VL6 — vocabulário fechado do módulo de parentesco privado
 * (docs internos do pacote de implantação; sem doc de arquitetura numerada
 * ainda — módulo novo, Etapa 1 de 11 do plano). Duas formas canônicas de
 * pessoa: `member` (Irmão cadastrado) e `familyPerson` (familiar externo,
 * histórico ou sem acesso) — nunca se copia nome/biografia entre elas, só se
 * referencia por `{ kind, id }`.
 */
export const FAMILY_PERSON_REF_KINDS = ['member', 'familyPerson'] as const;
export type FamilyPersonRefKind = (typeof FAMILY_PERSON_REF_KINDS)[number];

export const FAMILY_RELATION_KINDS = [
  'parent_of',
  'adoptive_parent_of',
  'spouse_of',
  'partner_of',
  'sibling_of',
  'step_parent_of',
  'guardian_of',
  'declared_kinship',
  'sponsor_of',
] as const;
export type FamilyRelationKind = (typeof FAMILY_RELATION_KINDS)[number];

export const FAMILY_RELATION_LABELS: Record<FamilyRelationKind, string> = {
  parent_of: 'Pai ou mãe de',
  adoptive_parent_of: 'Pai ou mãe adotivo(a) de',
  spouse_of: 'Cônjuge de',
  partner_of: 'Companheiro(a) de',
  sibling_of: 'Irmão ou irmã de',
  step_parent_of: 'Padrasto ou madrasta de',
  guardian_of: 'Responsável por',
  declared_kinship: 'Parentesco declarado',
  sponsor_of: 'Padrinho maçônico de',
};

/**
 * Sexo do familiar sem cadastro de Irmão (`FamilyPerson.sexo`), pedido de
 * Luís em 21/12/2026 para o Portal escrever avô ou avó, genro ou nora, em
 * vez de "avô ou avó". Opcional: sem resposta, o rótulo fica no par.
 */
export const FAMILY_PERSON_SEXOS = ['masculino', 'feminino'] as const;
export type FamilyPersonSexo = (typeof FAMILY_PERSON_SEXOS)[number];
export const FAMILY_PERSON_SEXO_LABELS: Record<FamilyPersonSexo, string> = {
  masculino: 'Masculino',
  feminino: 'Feminino',
};

/**
 * Escolhe o lado do par num rótulo de parentesco calculado ("Avô ou avó
 * paterno(a)" vira "Avô paterno" ou "Avó paterna"). Sem sexo, devolve o
 * rótulo como veio. Um Irmão cadastrado é sempre `masculino`.
 */
export function genderizeKinshipLabel(
  label: string,
  sexo: FamilyPersonSexo | null | undefined,
): string {
  if (!sexo) return label;
  const feminino = sexo === 'feminino';
  let out = label.replace(/^(\S+) ou (\S+)/, (_m, masc: string, fem: string) => {
    if (!feminino) return masc;
    return fem.charAt(0).toUpperCase() + fem.slice(1);
  });
  out = out.replace(/(\S+)\(a\)/g, (_m, base: string) =>
    feminino ? base.replace(/o$/, '') + 'a' : base,
  );
  return out.replace(/\s+/g, ' ').trim();
}

export const FAMILY_PARENT_ROLES = ['pai', 'mae', 'responsavel'] as const;
export type FamilyParentRole = (typeof FAMILY_PARENT_ROLES)[number];

export const FAMILY_CHILD_ROLES = ['filho', 'filha', 'descendente'] as const;
export type FamilyChildRole = (typeof FAMILY_CHILD_ROLES)[number];

/**
 * `private`: só responsável e administração; `administration`: administração
 * da Loja; `members`: Irmãos autenticados; `archive`: conteúdo histórico
 * autorizado no Acervo (Memorial — Etapa 9, não construído nesta fase).
 */
export const FAMILY_VISIBILITY_LEVELS = [
  'private',
  'administration',
  'members',
  'archive',
] as const;
export type FamilyVisibilityLevel = (typeof FAMILY_VISIBILITY_LEVELS)[number];

export const FAMILY_VISIBILITY_LABELS: Record<FamilyVisibilityLevel, string> = {
  private: 'Privado (só eu e a administração)',
  administration: 'Administração da Loja',
  members: 'Irmãos autenticados',
  archive: 'Acervo (histórico autorizado)',
};

export const FAMILY_CONFIRMATION_STATUSES = [
  'not_required',
  'pending',
  'confirmed',
  'declined',
] as const;
export type FamilyConfirmationStatus = (typeof FAMILY_CONFIRMATION_STATUSES)[number];

export const FAMILY_CONFIRMATION_STATUS_LABELS: Record<FamilyConfirmationStatus, string> = {
  not_required: 'Não exige confirmação',
  pending: 'Aguardando confirmação',
  confirmed: 'Confirmado',
  declined: 'Recusado',
};

export const FAMILY_REVIEW_STATUSES = ['draft', 'pending_review', 'verified', 'rejected'] as const;
export type FamilyReviewStatus = (typeof FAMILY_REVIEW_STATUSES)[number];

export const FAMILY_REVIEW_STATUS_LABELS: Record<FamilyReviewStatus, string> = {
  draft: 'Rascunho',
  pending_review: 'Aguardando revisão',
  verified: 'Verificado',
  rejected: 'Rejeitado',
};

export const FAMILY_SOURCE_KINDS = [
  'self_declaration',
  'family_report',
  'document',
  'archive_record',
  'lodge_record',
  'official_source',
] as const;
export type FamilySourceKind = (typeof FAMILY_SOURCE_KINDS)[number];

export const FAMILY_SOURCE_KIND_LABELS: Record<FamilySourceKind, string> = {
  self_declaration: 'Declaração própria',
  family_report: 'Relato familiar',
  document: 'Documento',
  archive_record: 'Registro do Acervo',
  lodge_record: 'Registro de Loja',
  official_source: 'Fonte oficial',
};

export const PERSON_LIFE_STATUSES = ['living', 'deceased', 'unknown'] as const;
export type PersonLifeStatus = (typeof PERSON_LIFE_STATUSES)[number];

export const PERSON_LIFE_STATUS_LABELS: Record<PersonLifeStatus, string> = {
  living: 'Vivo(a)',
  deceased: 'In Memoriam / Oriente Eterno',
  unknown: 'Não informado',
};

/**
 * Distingue "foi perguntado e a resposta é não" (`none`) de "ainda não se
 * sabe" (`unknown`) — nenhuma afiliação nunca é deduzida por parentesco.
 */
export const PERSON_FRATERNAL_LINK_STATUSES = ['none', 'unknown', 'has_affiliation'] as const;
export type PersonFraternalLinkStatus = (typeof PERSON_FRATERNAL_LINK_STATUSES)[number];

export const PERSON_FRATERNAL_LINK_STATUS_LABELS: Record<PersonFraternalLinkStatus, string> = {
  none: 'Sem vínculo maçônico ou paramaçônico',
  unknown: 'Não sei informar',
  has_affiliation: 'Possui vínculo',
};

export const FRATERNAL_AFFILIATION_KINDS = [
  'mason',
  'demolay',
  'jobs_daughters',
  'eastern_star',
  'rainbow_girls',
  'female_fraternity',
  'castle',
  'bee_circle',
  'lowton',
  'paramasonic_other',
] as const;
export type FraternalAffiliationKind = (typeof FRATERNAL_AFFILIATION_KINDS)[number];

export const FRATERNAL_AFFILIATION_LABELS: Record<FraternalAffiliationKind, string> = {
  mason: 'Maçonaria',
  demolay: 'Ordem DeMolay',
  jobs_daughters: 'Ordem Internacional das Filhas de Jó',
  eastern_star: 'Ordem da Estrela do Oriente',
  rainbow_girls: 'Ordem Internacional do Arco-Íris para Meninas',
  female_fraternity: 'Fraternidade Feminina',
  castle: 'Castelo',
  bee_circle: 'Abelhinhas',
  lowton: 'Lowton',
  paramasonic_other: 'Outra organização maçônica ou paramaçônica',
};

/** Tipos cadastráveis como `ParamasonicEntity` — todo `FraternalAffiliationKind` exceto `mason` (a própria Loja não é uma entidade paramaçônica). */
export const PARAMASONIC_ENTITY_KINDS = FRATERNAL_AFFILIATION_KINDS.filter(
  (kind) => kind !== 'mason',
) as Exclude<FraternalAffiliationKind, 'mason'>[];

export const PARAMASONIC_ENTITY_STATUSES = ['ativa', 'em_implantacao', 'inativa'] as const;
export type ParamasonicEntityStatus = (typeof PARAMASONIC_ENTITY_STATUSES)[number];

export const PARAMASONIC_ENTITY_STATUS_LABELS: Record<ParamasonicEntityStatus, string> = {
  ativa: 'Ativa',
  em_implantacao: 'Em implantação',
  inativa: 'Inativa',
};

export const PARAMASONIC_ENTITY_MEMBER_SITUATIONS = ['ativo', 'inativo'] as const;
export type ParamasonicEntityMemberSituation =
  (typeof PARAMASONIC_ENTITY_MEMBER_SITUATIONS)[number];

export const PARAMASONIC_ENTITY_MEMBER_SITUATION_LABELS: Record<
  ParamasonicEntityMemberSituation,
  string
> = {
  ativo: 'Ativo',
  inativo: 'Inativo',
};

/**
 * Classificação institucional do integrante dentro da entidade paramaçônica
 * (estrutura do DeMolay confirmada pelo Administrador — reaproveitável por
 * outras entidades que tenham categorias equivalentes). `null` em
 * `ParamasonicEntityMember.categoria` significa "ainda não classificado" —
 * o cadastro histórico (import DeMolay, corpo próprio de outras entidades)
 * entra assim e fica disponível pra revisão manual, um por um.
 */
export const PARAMASONIC_ENTITY_MEMBER_CATEGORIES = [
  'escudeiro',
  'demolay_ativo',
  'cavaleiro',
  'senior_demolay',
  'macom_conselho',
  'clube_apoio',
] as const;
export type ParamasonicEntityMemberCategory = (typeof PARAMASONIC_ENTITY_MEMBER_CATEGORIES)[number];

export const PARAMASONIC_ENTITY_MEMBER_CATEGORY_LABELS: Record<
  ParamasonicEntityMemberCategory,
  string
> = {
  escudeiro: 'Escudeiro',
  demolay_ativo: 'DeMolay Ativo',
  cavaleiro: 'Cavaleiro',
  senior_demolay: 'Sênior DeMolay',
  macom_conselho: 'Maçom (Conselho Consultivo)',
  clube_apoio: 'Clube de Mães e Amigos',
};

export const PARAMASONIC_ENTITY_MEMBER_CATEGORY_GROUPS = [
  'membros_juvenis',
  'membros_adultos',
  'outros_vinculos_apoio',
] as const;
export type ParamasonicEntityMemberCategoryGroup =
  (typeof PARAMASONIC_ENTITY_MEMBER_CATEGORY_GROUPS)[number];

export const PARAMASONIC_ENTITY_MEMBER_CATEGORY_GROUP_LABELS: Record<
  ParamasonicEntityMemberCategoryGroup,
  string
> = {
  membros_juvenis: 'Membros Juvenis (Ativos)',
  membros_adultos: 'Membros Adultos',
  outros_vinculos_apoio: 'Outros Vínculos de Apoio',
};

export const PARAMASONIC_ENTITY_MEMBER_CATEGORY_GROUP_BY_CATEGORY: Record<
  ParamasonicEntityMemberCategory,
  ParamasonicEntityMemberCategoryGroup
> = {
  escudeiro: 'membros_juvenis',
  demolay_ativo: 'membros_juvenis',
  cavaleiro: 'membros_juvenis',
  senior_demolay: 'membros_adultos',
  macom_conselho: 'membros_adultos',
  clube_apoio: 'outros_vinculos_apoio',
};

export const FRATERNAL_UNIT_KINDS = [
  'lodge',
  'chapter',
  'bethel',
  'assembly',
  'fraternity',
  'other',
] as const;
export type FraternalUnitKind = (typeof FRATERNAL_UNIT_KINDS)[number];

export const FRATERNAL_UNIT_KIND_LABELS: Record<FraternalUnitKind, string> = {
  lodge: 'Loja',
  chapter: 'Capítulo',
  bethel: 'Bethel',
  assembly: 'Assembleia',
  fraternity: 'Fraternidade',
  other: 'Outra unidade',
};

/**
 * Grupos de exibição do "Meu Espaço" (04_TELAS_E_FLUXOS.md §1) — derivados do
 * parentesco calculado, não persistidos.
 */
export const FAMILY_DISPLAY_GROUPS = [
  'ascendentes',
  'familia_proxima',
  'descendentes',
  'familia_por_afinidade',
  'outros_vinculos',
] as const;
export type FamilyDisplayGroup = (typeof FAMILY_DISPLAY_GROUPS)[number];

export const FAMILY_DISPLAY_GROUP_LABELS: Record<FamilyDisplayGroup, string> = {
  ascendentes: 'Ascendentes',
  familia_proxima: 'Família próxima',
  descendentes: 'Descendentes',
  familia_por_afinidade: 'Família por afinidade',
  outros_vinculos: 'Outros vínculos',
};

/**
 * Classifica um rótulo de parentesco já calculado (`DerivedKinship.label`,
 * `deriveKinships` no domínio) num dos 5 grupos de exibição acima.
 * Comparação por prefixo porque o domínio acrescenta o sufixo
 * "materno(a)"/"paterno(a)" em avô/bisavô. Vive em `@vl6/shared` (não em
 * `apps/web`) porque é usada tanto pelo "Meu Espaço" (visão própria, web)
 * quanto pelo perfil público da Central (`GetPublicMemberProfileUseCase`,
 * pacote de domínio, que não pode importar de `apps/web`).
 */
export function classifyFamilyDisplayGroup(label: string): FamilyDisplayGroup {
  if (/^(Pai ou mãe|Avô ou avó|Bisavô ou bisavó|Trisavô ou trisavó)/.test(label))
    return 'ascendentes';
  if (/^(Filho ou filha|Neto ou neta|Bisneto ou bisneta)/.test(label)) return 'descendentes';
  if (/^(Irmão ou irmã|Cônjuge)/.test(label)) return 'familia_proxima';
  if (/^(Sogro ou sogra|Genro ou nora|Cunhado ou cunhada)/.test(label))
    return 'familia_por_afinidade';
  return 'outros_vinculos'; // Tio/tia, sobrinho/sobrinha, primo/prima, parentesco declarado
}
