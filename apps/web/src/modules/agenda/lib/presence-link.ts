import { BRAZIL_TIME_ZONE } from '@vl6/shared';

/**
 * Link de confirmação de presença para mandar no grupo de WhatsApp
 * (Luís, 19/12/2026). Um link só por evento, para o grupo todo: o Irmão
 * toca, entra no Portal (pede login se preciso) e responde "Vou" ou
 * "Não vou". Só existe para evento de presença indispensável.
 */
export const PORTAL_BASE_URL = 'https://portal.vl6.com.br';

export function presenceLinkPath(eventId: string): string {
  return `/presenca/${encodeURIComponent(eventId)}`;
}

export function presenceLinkUrl(eventId: string): string {
  return `${PORTAL_BASE_URL}${presenceLinkPath(eventId)}`;
}

export interface PresenceEventInfo {
  id: string;
  titulo: string;
  dataInicio: Date;
  local: string;
  traje?: string | null;
  chegadaSugerida?: string | null;
}

function part(date: Date, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: BRAZIL_TIME_ZONE, ...options }).format(date);
}

/** "sábado, 20/12, às 20:00" */
export function presenceDateLabel(date: Date): string {
  const day = part(date, { weekday: 'long', day: '2-digit', month: '2-digit' });
  const time = part(date, { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${day}, às ${time}`;
}

/** Convite pronto para colar no grupo de WhatsApp. */
export function buildPresenceInvite(event: PresenceEventInfo): string {
  const lines = [
    `🔺 *${event.titulo}* 🔺`,
    `🗓️ ${presenceDateLabel(event.dataInicio)}`,
  ];
  if (event.local.trim()) lines.push(`📍 ${event.local.trim()}`);
  if (event.chegadaSugerida?.trim()) lines.push(`🕰️ Chegada: ${event.chegadaSugerida.trim()}`);
  if (event.traje?.trim()) lines.push(`👔 Traje: ${event.traje.trim()}`);
  lines.push(
    '',
    'Presença indispensável. Confirme pelo Portal, tocando no link:',
    presenceLinkUrl(event.id),
    '',
    'Tríplice e fraternal abraço.',
  );
  return lines.join('\n');
}

/** Lista numerada de quem confirmou, no formato da lista do grupo. */
export function buildPresenceList(
  event: PresenceEventInfo,
  confirmados: string[],
  listaDeEspera: string[] = [],
): string {
  const lines = [`*${event.titulo}*`, presenceDateLabel(event.dataInicio), '', '✅ Confirmados:'];
  if (confirmados.length === 0) lines.push('Ninguém confirmou ainda.');
  else confirmados.forEach((nome, i) => lines.push(`${i + 1}. ${nome}`));
  if (listaDeEspera.length > 0) {
    lines.push('', '⏳ Lista de espera:');
    listaDeEspera.forEach((nome, i) => lines.push(`${i + 1}. ${nome}`));
  }
  lines.push('', 'Ainda não confirmou? Toque no link:', presenceLinkUrl(event.id));
  return lines.join('\n');
}
