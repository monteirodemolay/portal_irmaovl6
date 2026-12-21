/**
 * `classifyFamilyDisplayGroup` mudou para `@vl6/shared` (é usada também pelo
 * perfil público da Central, no pacote de domínio, que não pode importar de
 * `apps/web`) — reexportada aqui só para não quebrar quem já importava
 * daqui.
 */
export { classifyFamilyDisplayGroup } from '@vl6/shared';

/**
 * Vínculo direto oferecido no painel "Adicionar familiar"
 * (04_TELAS_E_FLUXOS.md §3) — sempre relativo à pessoa-âncora escolhida no
 * formulário (o próprio Irmão por padrão, ou um familiar que ele já
 * gerencia, permitindo montar a cadeia bisavô -> avô -> mãe -> Irmão aos
 * poucos). Cobre o vocabulário fechado de `FAMILY_RELATION_KINDS`.
 */
export const DIRECT_LINK_KINDS = [
  'mae',
  'pai',
  'filho_filha',
  'conjuge',
  'companheiro',
  'irmao_irma',
  'responsavel',
  'padrasto_madrasta',
  'outro',
  // Legado da família (21/12/2026): escolhas com sexo já definido e a
  // filiação maçônica entre Irmãos.
  'filho',
  'filha',
  'irmao',
  'irma',
  'padrinho',
  'afilhado',
] as const;
export type DirectLinkKind = (typeof DIRECT_LINK_KINDS)[number];

/**
 * Sempre fraseado "Ele(a) é meu/minha ___" — a pessoa que você vai buscar/
 * cadastrar abaixo é o sujeito, você (ou o familiar-âncora escolhido) é
 * quem recebe o vínculo. Antes usava "É mãe de"/"É filho(a) de" sem deixar
 * claro de quem era o "de" — Administrador confirmou o erro real: marcou
 * "É filho(a) de" pra cadastrar o próprio pai, esperando que significasse
 * "eu sou filho de", quando o sistema (corretamente, mas ambiguamente)
 * tratava como "essa pessoa é filha minha". O vínculo salvo (`parent_of`
 * etc., ver `resolveRelationEndpoints`) não muda — só o texto, agora
 * impossível de ler ao contrário.
 */
export const DIRECT_LINK_LABELS: Record<DirectLinkKind, string> = {
  mae: 'Ele(a) é minha mãe',
  pai: 'Ele(a) é meu pai',
  filho_filha: 'Ele(a) é meu(minha) filho(a)',
  conjuge: 'Ele(a) é meu(minha) cônjuge',
  companheiro: 'Ele(a) é meu(minha) companheiro(a)',
  irmao_irma: 'Ele(a) é meu(minha) irmão(ã)',
  responsavel: 'Ele(a) é meu(minha) responsável (tutor/guardião)',
  padrasto_madrasta: 'Ele(a) é meu padrasto ou minha madrasta',
  outro: 'Outro vínculo (declarar)',
  filho: 'Ele é meu filho',
  filha: 'Ela é minha filha',
  irmao: 'Ele é meu irmão',
  irma: 'Ela é minha irmã',
  padrinho: 'Ele é meu padrinho maçônico',
  afilhado: 'Ele é meu afilhado maçônico',
};

/** Opções do "Quem é essa pessoa?" do Legado da família, na ordem da prévia aprovada. */
export const LEGADO_QUEM_E: { value: DirectLinkKind; label: string; sexo: 'masculino' | 'feminino' | null }[] = [
  { value: 'pai', label: 'Pai', sexo: 'masculino' },
  { value: 'mae', label: 'Mãe', sexo: 'feminino' },
  { value: 'filho', label: 'Filho', sexo: 'masculino' },
  { value: 'filha', label: 'Filha', sexo: 'feminino' },
  { value: 'irmao', label: 'Irmão', sexo: 'masculino' },
  { value: 'irma', label: 'Irmã', sexo: 'feminino' },
  { value: 'conjuge', label: 'Cônjuge', sexo: null },
  { value: 'companheiro', label: 'Companheiro ou companheira', sexo: null },
  { value: 'padrasto_madrasta', label: 'Padrasto ou madrasta', sexo: null },
  { value: 'responsavel', label: 'Responsável', sexo: null },
  { value: 'padrinho', label: 'Padrinho maçônico', sexo: 'masculino' },
  { value: 'afilhado', label: 'Afilhado maçônico', sexo: 'masculino' },
  { value: 'outro', label: 'Outro parentesco (escrever)', sexo: null },
];

/** Sexo que a própria escolha já diz (pai, filha...), para não perguntar de novo. */
export function sexoDoVinculo(linkKind: DirectLinkKind): 'masculino' | 'feminino' | null {
  return LEGADO_QUEM_E.find((o) => o.value === linkKind)?.sexo ?? null;
}

/** Padrinho e afilhado só existem entre dois Irmãos cadastrados. */
export function vinculoSoEntreIrmaos(linkKind: DirectLinkKind): boolean {
  return linkKind === 'padrinho' || linkKind === 'afilhado';
}

export interface RelationEndpoints {
  fromKind: 'member' | 'familyPerson';
  fromId: string;
  toKind: 'member' | 'familyPerson';
  toId: string;
  relationKind:
    | 'parent_of'
    | 'spouse_of'
    | 'partner_of'
    | 'sibling_of'
    | 'guardian_of'
    | 'step_parent_of'
    | 'declared_kinship'
    | 'sponsor_of';
  parentRole: 'pai' | 'mae' | 'responsavel' | null;
  childRole: 'filho' | 'filha' | 'descendente' | null;
}

/**
 * Resolve as duas pontas e o tipo de relação a partir do vínculo direto
 * escolhido no formulário — `anchor` é a pessoa já existente na rede (o
 * próprio Irmão ou um familiar que ele gerencia), `person` é a pessoa
 * nova/encontrada sendo ligada a ela.
 */
export function resolveRelationEndpoints(
  linkKind: DirectLinkKind,
  anchor: { kind: 'member' | 'familyPerson'; id: string },
  person: { kind: 'member' | 'familyPerson'; id: string },
): Omit<RelationEndpoints, 'relationKind'> & { relationKind: RelationEndpoints['relationKind'] } {
  switch (linkKind) {
    case 'mae':
      return {
        fromKind: person.kind,
        fromId: person.id,
        toKind: anchor.kind,
        toId: anchor.id,
        relationKind: 'parent_of',
        parentRole: 'mae',
        childRole: null,
      };
    case 'pai':
      return {
        fromKind: person.kind,
        fromId: person.id,
        toKind: anchor.kind,
        toId: anchor.id,
        relationKind: 'parent_of',
        parentRole: 'pai',
        childRole: null,
      };
    case 'filho':
    case 'filha':
      return {
        fromKind: anchor.kind,
        fromId: anchor.id,
        toKind: person.kind,
        toId: person.id,
        relationKind: 'parent_of',
        parentRole: null,
        childRole: linkKind,
      };
    case 'irmao':
    case 'irma':
      return {
        fromKind: anchor.kind,
        fromId: anchor.id,
        toKind: person.kind,
        toId: person.id,
        relationKind: 'sibling_of',
        parentRole: null,
        childRole: null,
      };
    case 'padrinho':
      return {
        fromKind: person.kind,
        fromId: person.id,
        toKind: anchor.kind,
        toId: anchor.id,
        relationKind: 'sponsor_of',
        parentRole: null,
        childRole: null,
      };
    case 'afilhado':
      return {
        fromKind: anchor.kind,
        fromId: anchor.id,
        toKind: person.kind,
        toId: person.id,
        relationKind: 'sponsor_of',
        parentRole: null,
        childRole: null,
      };
    case 'filho_filha':
      return {
        fromKind: anchor.kind,
        fromId: anchor.id,
        toKind: person.kind,
        toId: person.id,
        relationKind: 'parent_of',
        parentRole: null,
        // Rótulo exibido é sempre "Filho ou filha" (deriveKinships,
        // classifyFamilyDisplayGroup) independente do gênero — não há
        // opção separada "filho"/"filha" no formulário, então
        // `descendente` cobre ambos sem forçar essa distinção.
        childRole: 'descendente',
      };
    case 'conjuge':
      return {
        fromKind: anchor.kind,
        fromId: anchor.id,
        toKind: person.kind,
        toId: person.id,
        relationKind: 'spouse_of',
        parentRole: null,
        childRole: null,
      };
    case 'companheiro':
      return {
        fromKind: anchor.kind,
        fromId: anchor.id,
        toKind: person.kind,
        toId: person.id,
        relationKind: 'partner_of',
        parentRole: null,
        childRole: null,
      };
    case 'irmao_irma':
      return {
        fromKind: anchor.kind,
        fromId: anchor.id,
        toKind: person.kind,
        toId: person.id,
        relationKind: 'sibling_of',
        parentRole: null,
        childRole: null,
      };
    case 'responsavel':
      return {
        fromKind: person.kind,
        fromId: person.id,
        toKind: anchor.kind,
        toId: anchor.id,
        relationKind: 'guardian_of',
        parentRole: 'responsavel',
        childRole: null,
      };
    case 'padrasto_madrasta':
      return {
        fromKind: person.kind,
        fromId: person.id,
        toKind: anchor.kind,
        toId: anchor.id,
        relationKind: 'step_parent_of',
        parentRole: null,
        childRole: null,
      };
    case 'outro':
      return {
        fromKind: anchor.kind,
        fromId: anchor.id,
        toKind: person.kind,
        toId: person.id,
        relationKind: 'declared_kinship',
        parentRole: null,
        childRole: null,
      };
  }
}
