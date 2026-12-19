/** Coleções das Métricas do Portal (19/12/2026). */
export const COLECAO_ACESSOS = 'accessLogs';
export const COLECAO_DIARIO = 'accessDaily';
export const COLECAO_IRMAO_ACESSO = 'memberAccess';
export const COLECAO_FALHAS_LOGIN = 'loginFailures';

/** Prazos de guarda decididos por Luís em 19/12/2026. */
export const MESES_GUARDA_ACESSOS = 12;
export const MESES_GUARDA_AUDITORIA = 24;

const FUSO = 'America/Sao_Paulo';

/** Dia (AAAA-MM-DD) e hora (0 a 23) no horário de Brasília. */
export function diaEHora(data: Date): { dia: string; hora: number; semana: number } {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(data);
  const v = (t: string) => partes.find((p) => p.type === t)?.value ?? '';
  const dias = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    dia: `${v('year')}-${v('month')}-${v('day')}`,
    hora: Number(v('hour')),
    semana: Math.max(0, dias.indexOf(v('weekday'))),
  };
}

export function idDiario(tenantId: string, dia: string): string {
  return `${tenantId}_${dia}`;
}

/**
 * Endereço guardado nas contagens: sem parâmetros e com identificadores
 * longos de banco trocados por ":id", para não espalhar uma linha por ficha.
 */
export function normalizarCaminho(caminho: string): string {
  const semQuery = caminho.split('?')[0]?.split('#')[0] ?? '/';
  const limpo = semQuery
    .split('/')
    .map((parte) => (/^[A-Za-z0-9]{20,}$/.test(parte) ? ':id' : parte))
    .join('/')
    .slice(0, 140);
  return limpo || '/';
}
