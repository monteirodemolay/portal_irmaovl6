/**
 * Exceção estreita à trava do Portal em construção, autorizada por Luís em
 * 19/12/2026 ("Abrir só o link"): enquanto o Portal do Irmão estiver
 * fechado, qualquer Irmão logado com `event:read` abre só a página do link
 * de confirmação de presença (`/presenca/<evento>`) enviado no WhatsApp.
 * O resto do Portal continua fechado, e a página aparece sem menu, para o
 * Irmão não ser levado às áreas travadas.
 */
const PRESENCE_LINK_PATTERN = /^\/presenca\/[^/]+\/?$/;

export function isPresenceLinkPath(pathname: string | null | undefined): boolean {
  return typeof pathname === 'string' && PRESENCE_LINK_PATTERN.test(pathname);
}
