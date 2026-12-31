const TRES_HORAS_MS = 3 * 60 * 60 * 1000;
const UM_DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Último instante da Gestão. O formulário grava só o dia (`2026-12-31`, meia
 * noite UTC), e a Gestão vale até o fim desse dia no horário de Brasília
 * (UTC-3). Comparar direto com `periodoFim` encerrava a Gestão às 21h da
 * véspera e deixava o último dia sem Venerável e sem cargos.
 */
export function fimDoPeriodo(periodoFim: Date | string): Date {
  const fim = new Date(periodoFim);
  const dia = Date.UTC(fim.getUTCFullYear(), fim.getUTCMonth(), fim.getUTCDate());
  return new Date(dia + UM_DIA_MS + TRES_HORAS_MS - 1);
}

/** A data cai dentro da Gestão, contando o último dia inteiro? */
export function dentroDoPeriodo(
  term: { periodoInicio: Date | string; periodoFim: Date | string },
  at: Date | string,
): boolean {
  const instante = new Date(at).getTime();
  return (
    new Date(term.periodoInicio).getTime() <= instante &&
    instante <= fimDoPeriodo(term.periodoFim).getTime()
  );
}
