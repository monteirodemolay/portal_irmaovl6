import { revalidateTag } from 'next/cache';

/** Etiqueta do cache compartilhado das páginas públicas (load-public-home.ts). */
export const PUBLIC_HOME_CACHE_TAG = 'public-home';

/**
 * Publicar, editar ou retirar conteúdo que aparece no Site (Notícias,
 * Palavra do Venerável, Gestão, agenda pública, Acervo público) marca o
 * cache compartilhado como vencido (auditoria de 18/12/2026, M4). A
 * próxima visita relê o banco uma vez; as seguintes voltam ao cache.
 * Nunca falha a ação que publicou.
 */
export function invalidarSitePublico(): void {
  try {
    revalidateTag(PUBLIC_HOME_CACHE_TAG);
  } catch {
    // Fora de requisição (teste, script): nada a invalidar.
  }
}
