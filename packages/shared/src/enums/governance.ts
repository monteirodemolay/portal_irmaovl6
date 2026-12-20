/**
 * docs/architecture/03-modelo-dados.md — cargos de ocorrência única por
 * gestão (Diácono e Experto são a exceção, admitem múltiplos via `ordem`).
 */
export const BOARD_POSITION_KEYS = [
  'veneravel_mestre',
  'primeiro_vigilante',
  'segundo_vigilante',
  'orador',
  'secretario',
  'secretario_adjunto',
  'tesoureiro',
  'chanceler',
  'hospitaleiro',
  'mestre_harmonia',
  'mestre_cerimonias',
  'mestre_cerimonias_adjunto',
  'instrutor_ritualistica_liturgia',
  'mestre_banquetes',
  'arquiteto_decorador',
  'porta_bandeira',
  'porta_espada',
  'porta_estandarte',
  'diacono',
  'experto',
  'guarda_templo',
  'cobridor',
] as const;
export type BoardPositionKey = (typeof BOARD_POSITION_KEYS)[number];

export const SINGLE_OCCURRENCE_BOARD_POSITIONS: BoardPositionKey[] = BOARD_POSITION_KEYS.filter(
  (key) => key !== 'diacono' && key !== 'experto',
);

export const BOARD_POSITION_LABELS: Record<BoardPositionKey, string> = {
  veneravel_mestre: 'Venerável Mestre',
  primeiro_vigilante: '1º Vigilante',
  segundo_vigilante: '2º Vigilante',
  orador: 'Orador',
  secretario: 'Secretário',
  secretario_adjunto: 'Secretário Adjunto',
  tesoureiro: 'Tesoureiro',
  chanceler: 'Chanceler',
  hospitaleiro: 'Hospitaleiro',
  mestre_harmonia: 'Mestre de Harmonia',
  mestre_cerimonias: 'Mestre de Cerimônias',
  mestre_cerimonias_adjunto: 'Mestre de Cerimônias Adjunto',
  instrutor_ritualistica_liturgia: 'Instrutor de Ritualística e Liturgia',
  mestre_banquetes: 'Mestre de Banquetes',
  arquiteto_decorador: 'Arquiteto Decorador',
  porta_bandeira: 'Porta-Bandeira',
  porta_espada: 'Porta-Espada',
  porta_estandarte: 'Porta-Estandarte',
  diacono: 'Diácono',
  experto: 'Experto',
  guarda_templo: 'Guarda do Templo',
  cobridor: 'Cobridor do Templo',
};

function isBoardPositionKey(cargo: string): cargo is BoardPositionKey {
  return (BOARD_POSITION_KEYS as readonly string[]).includes(cargo);
}

/** Palavras de códigos de cargo que precisam de acento ou forma própria. */
const PALAVRAS_DE_CARGO: Record<string, string> = {
  primeiro: '1º',
  segundo: '2º',
  terceiro: '3º',
  veneravel: 'Venerável',
  secretario: 'Secretário',
  cerimonias: 'Cerimônias',
  diacono: 'Diácono',
  ritualistica: 'Ritualística',
  liturgia: 'Liturgia',
  orador: 'Orador',
  adjunto: 'Adjunto',
  de: 'de',
  do: 'do',
  da: 'da',
  dos: 'dos',
  das: 'das',
  e: 'e',
};

/**
 * Código gravado no banco que não está no mapa (ex.: cargo importado ou
 * renomeado) vira nome legível em vez de aparecer como "um_codigo"
 * (pedido de Luís, 20/12/2026). Texto digitado pelo usuário, com espaço
 * ou maiúscula, fica como está.
 */
function humanizarCodigoDeCargo(cargo: string): string {
  if (!/^[a-z0-9_]+$/.test(cargo) || !cargo.includes('_')) return cargo;
  return cargo
    .split('_')
    .filter(Boolean)
    .map((palavra, i) => {
      const conhecida = PALAVRAS_DE_CARGO[palavra];
      if (conhecida && (i > 0 || !/^[a-z]/.test(conhecida))) return conhecida;
      const base = conhecida ?? palavra;
      return base.charAt(0).toUpperCase() + base.slice(1);
    })
    .join(' ');
}

/**
 * Rótulo de exibição de um cargo, único mapa de nomes do sistema. Código
 * conhecido usa `BOARD_POSITION_LABELS`; código desconhecido no formato do
 * banco é escrito por extenso; cargo extra digitado fica como foi digitado.
 */
export function getBoardPositionLabel(cargo: string): string {
  return isBoardPositionKey(cargo) ? BOARD_POSITION_LABELS[cargo] : humanizarCodigoDeCargo(cargo);
}

/**
 * Ordem hierárquica maçônica clássica da Diretoria — usada pra ordenar a
 * composição de uma Gestão (tela pública `/acervo/gestoes/[gestaoId]`),
 * nunca a ordem de cadastro (`BoardPositionAssignment.ordem`, que só
 * distingue múltiplas ocorrências do mesmo cargo — Diácono/Experto).
 * Cargo extra digitado pelo usuário (fora de `BOARD_POSITION_KEYS`) vai
 * pro fim, na ordem em que aparece.
 */
export const BOARD_POSITION_HIERARCHY_ORDER: BoardPositionKey[] = [
  'veneravel_mestre',
  'primeiro_vigilante',
  'segundo_vigilante',
  'orador',
  'secretario',
  'secretario_adjunto',
  'tesoureiro',
  'chanceler',
  'hospitaleiro',
  'diacono',
  'mestre_cerimonias',
  'mestre_cerimonias_adjunto',
  'instrutor_ritualistica_liturgia',
  'mestre_banquetes',
  'arquiteto_decorador',
  'porta_bandeira',
  'porta_espada',
  'porta_estandarte',
  'experto',
  'guarda_templo',
  'cobridor',
  'mestre_harmonia',
];

export function getBoardPositionHierarchyRank(cargo: string): number {
  const index = BOARD_POSITION_HIERARCHY_ORDER.indexOf(cargo as BoardPositionKey);
  return index === -1 ? BOARD_POSITION_HIERARCHY_ORDER.length : index;
}

/**
 * Rótulo com distinção ordinal (ex.: "1º Diácono", "2º Experto") pros
 * cargos que admitem múltiplas ocorrências na mesma Gestão — `posicao` é a
 * posição do titular dentro do próprio cargo (1-based, já ordenada por
 * `BoardPositionAssignment.ordem`), não a chave bruta de `ordem` em si
 * (evita depender de o Administrador ter digitado 1/2 certinho no
 * cadastro).
 */
export function getBoardPositionOrdinalLabel(cargo: string, posicao: number): string {
  if ((cargo === 'diacono' || cargo === 'experto') && posicao > 0) {
    return `${posicao}º ${getBoardPositionLabel(cargo)}`;
  }
  return getBoardPositionLabel(cargo);
}
