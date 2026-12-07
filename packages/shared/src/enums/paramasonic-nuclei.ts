import type { FraternalAffiliationKind } from './family-legacy';

/**
 * Núcleos etários de cada entidade paramaçônica. O núcleo é o que muda entre
 * entidades (a faixa de idade em que a pessoa entra); a página e o cadastro
 * são os mesmos para todas. A faixa é só sugestão para quem cadastra: a
 * decisão final é sempre do gestor da entidade.
 *
 * Faixas marcadas com `confirmar: true` ainda dependem de conferência com a
 * Grande Loja ou com o órgão superior da ordem e devem ser exibidas assim.
 */
export interface ParamasonicNucleus {
  key: string;
  label: string;
  /** Idade mínima em anos completos (inclusive). */
  minAge: number | null;
  /** Idade máxima em anos completos (inclusive). `null` sem limite. */
  maxAge: number | null;
  /** `true` quando o núcleo é formado por adultos (sem sugestão por idade jovem). */
  adult: boolean;
  confirmar: boolean;
  note: string | null;
}

/** Entidades que têm página própria no módulo. Castelo e Abelhinhas são núcleos de DeMolay e Filhas de Jó. */
export const PARAMASONIC_NUCLEI_BY_KIND: Partial<
  Record<FraternalAffiliationKind, ParamasonicNucleus[]>
> = {
  demolay: [
    {
      key: 'escudeiros',
      label: 'Escudeiros (Castelo)',
      minAge: 7,
      maxAge: 11,
      adult: false,
      confirmar: false,
      note: 'De 7 anos completos até 12 anos incompletos, conforme informado pela Loja.',
    },
    {
      key: 'demolay',
      label: 'DeMolay',
      minAge: 12,
      maxAge: 20,
      adult: false,
      confirmar: false,
      note: 'De 12 anos até completar 21.',
    },
    {
      key: 'senior',
      label: 'Sênior DeMolay',
      minAge: 21,
      maxAge: null,
      adult: true,
      confirmar: false,
      note: null,
    },
  ],
  jobs_daughters: [
    {
      key: 'abelhinhas',
      label: 'Abelhinhas',
      minAge: 0,
      maxAge: 9,
      adult: false,
      confirmar: true,
      note: 'Menores de 10 anos. Conferir regulamento local.',
    },
    {
      key: 'filhas-de-jo',
      label: 'Filhas de Jó',
      minAge: 10,
      maxAge: 20,
      adult: false,
      confirmar: false,
      note: 'De 10 a 20 anos, com parentesco maçônico.',
    },
    {
      key: 'conselho-guardiao',
      label: 'Conselho Guardião',
      minAge: 20,
      maxAge: null,
      adult: true,
      confirmar: false,
      note: 'Homens Mestres Maçons e mulheres com o parentesco exigido.',
    },
  ],
  female_fraternity: [
    {
      key: 'associadas',
      label: 'Associadas',
      minAge: null,
      maxAge: null,
      adult: true,
      confirmar: true,
      note: 'Esposas e mães de maçons. Critérios sob a Grande Loja de Goiás a confirmar.',
    },
  ],
};

/** Parentesco da pessoa com o Irmão maçom que a vincula à entidade. */
export const PARAMASONIC_KINSHIP_KINDS = [
  'filho',
  'filha',
  'neto',
  'neta',
  'sobrinho',
  'sobrinha',
  'esposa',
  'mae',
  'parente_por_casamento',
  'indicado_sem_parentesco',
] as const;
export type ParamasonicKinship = (typeof PARAMASONIC_KINSHIP_KINDS)[number];

export const PARAMASONIC_KINSHIP_LABELS: Record<ParamasonicKinship, string> = {
  filho: 'Filho de maçom',
  filha: 'Filha de maçom',
  neto: 'Neto de maçom',
  neta: 'Neta de maçom',
  sobrinho: 'Sobrinho de maçom',
  sobrinha: 'Sobrinha de maçom',
  esposa: 'Esposa de maçom',
  mae: 'Mãe de maçom',
  parente_por_casamento: 'Parentesco por casamento ou lei',
  indicado_sem_parentesco: 'Indicado ou apadrinhado, sem parentesco',
};

/** Parentescos aceitos por entidade. DeMolay não exige parentesco; Filhas de Jó exige; Fraternidade Feminina aceita só mãe e esposa. */
export const PARAMASONIC_KINSHIPS_BY_KIND: Partial<
  Record<FraternalAffiliationKind, readonly ParamasonicKinship[]>
> = {
  demolay: ['filho', 'neto', 'sobrinho', 'indicado_sem_parentesco'],
  jobs_daughters: ['filha', 'neta', 'sobrinha', 'parente_por_casamento', 'indicado_sem_parentesco'],
  female_fraternity: ['esposa', 'mae'],
};

/** Calcula a idade em anos completos a partir do ano de nascimento (aproximação por ano, sem guardar data completa). */
export function ageFromBirthYear(birthYear: number, today: Date): number {
  return today.getUTCFullYear() - birthYear;
}

/**
 * Sugere o núcleo pela idade. Em sobreposição (ex.: 20 anos entre Filhas de Jó
 * e Conselho Guardião) prefere o núcleo jovem. Devolve `null` quando a entidade
 * não tem núcleos ou a idade não cabe em nenhum.
 */
export function suggestNucleus(
  kind: FraternalAffiliationKind,
  age: number,
): ParamasonicNucleus | null {
  const nuclei = PARAMASONIC_NUCLEI_BY_KIND[kind];
  if (!nuclei || age < 0) return null;
  const young = nuclei.find(
    (n) =>
      !n.adult && n.minAge !== null && age >= n.minAge && (n.maxAge === null || age <= n.maxAge),
  );
  if (young) return young;
  return (
    nuclei.find((n) => n.adult && (n.minAge === null || age >= n.minAge) && n.minAge !== null) ??
    null
  );
}
