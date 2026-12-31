// Datas do site público, em arquivo próprio sem código de servidor.
// A lista de notícias roda no navegador e usa a formatação daqui,
// sem puxar a casca pública inteira para o pacote do cliente.
export function formatPublicDate(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
}

/**
 * Dia do cadastro, sem hora (início e fim de Gestão). Fica gravado à
 * meia-noite UTC: no fuso de Brasília aparecia o dia anterior.
 */
export function formatPublicCivilDate(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

/** "há 11 horas", "há 3 dias": tempo relativo como no blog do Wix. */
export function formatPublicRelative(iso: string | null, now = new Date()): string {
  if (!iso) return '';
  const diffSeconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
  const abs = Math.abs(diffSeconds);
  if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60) || -1, 'minute');
  if (abs < 86400) return rtf.format(Math.round(diffSeconds / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSeconds / 86400), 'day');
  if (abs < 86400 * 365) return rtf.format(Math.round(diffSeconds / (86400 * 30)), 'month');
  return formatPublicDate(iso);
}
