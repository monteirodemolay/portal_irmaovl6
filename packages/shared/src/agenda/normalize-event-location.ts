/** Denominação institucional do Templo Ivan Damasceno. */
export const VL6_TEMPLE_LOCATION = 'Templo da Verdadeira Luz - Ivan Damasceno';

/** Texto gravado no Recesso sem local (agenda-actions). Não entra na lista de Locais. */
export const VL6_LODGE_LOCATION = 'Loja Maçônica Verdadeira Luz nº 06';

/** Corrige apenas os dois nomes antigos; locais distintos não são modificados. */
export function normalizeEventLocation(location: string): string {
  const normalized = location.trim().toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ');
  return normalized === 'templo da verdadeira luz' || normalized === 'a confirmar'
    ? VL6_TEMPLE_LOCATION
    : location;
}

/**
 * Chave de comparação de locais (lista de Locais dos eventos): ignora
 * acentos, maiúsculas e espaços repetidos, para "Salão  Paroquial" e
 * "salao paroquial" serem o mesmo local.
 */
export function eventLocationKey(location: string): string {
  return location
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ');
}

/** Link de busca no Google Maps para o endereço de um local. */
export function eventLocationMapUrl(endereco: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco.trim())}`;
}
