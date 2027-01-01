import { revalidateTag } from 'next/cache';

/** Etiqueta comum de todo o cache das páginas públicas (load-public-home.ts). */
export const PUBLIC_HOME_CACHE_TAG = 'public-home';

/**
 * Partes do Site que têm cache próprio (pedido de Luís, 20/12/2026, para o
 * banco não passar da cota grátis): publicar uma Notícia não relê as
 * Gestões, mexer na agenda não relê as Notícias, e assim por diante.
 */
export type ParteDoSite =
  | 'editorial'
  | 'agenda'
  | 'acervo'
  | 'gestoes'
  | 'biografias'
  | 'publicacoes'
  | 'paramaconicas';

export const TAG_DA_PARTE: Record<ParteDoSite, string> = {
  editorial: 'public-home:editorial',
  agenda: 'public-home:agenda',
  acervo: 'public-home:acervo',
  gestoes: 'public-home:gestoes',
  /** Biografias públicas dos Ex-Veneráveis (pop-up, 20/12/2026). */
  biografias: 'public-home:biografias',
  /** Produções dos Irmãos aprovadas para o site (21/12/2026). */
  publicacoes: 'public-home:publicacoes',
  /** Páginas das entidades paramaçônicas, lidas da ficha da Gestão (01/01/2027). */
  paramaconicas: 'public-home:paramaconicas',
};

/**
 * Caches compartilhados das telas do Irmão logado (não do Site):
 * a lista de Notícias e Palavras publicadas e a base do Acervo publicado.
 */
export const TAG_NOTICIAS_DO_PORTAL = 'portal:noticias';
export const TAG_ACERVO_DO_PORTAL = 'portal:acervo';

const TODAS = Object.keys(TAG_DA_PARTE) as ParteDoSite[];

function vencer(tag: string): void {
  try {
    revalidateTag(tag);
  } catch {
    // Fora de requisição (teste, script): nada a invalidar.
  }
}

/**
 * Publicar, editar ou retirar conteúdo que aparece no Site marca como
 * vencida só a parte afetada; sem parte, vence todas. A próxima visita
 * relê o banco uma vez, as seguintes voltam ao cache. Também vence os
 * caches das telas do Irmão que mostram o mesmo conteúdo: Notícias e
 * Palavra (editorial) e Acervo (acervo, agenda e editorial, porque os
 * cartões do Acervo levam o título do evento e as matérias ligadas).
 * Nunca falha a ação que publicou.
 */
export function invalidarSitePublico(...partes: ParteDoSite[]): void {
  const alvo = partes.length > 0 ? partes : TODAS;
  for (const parte of new Set(alvo)) vencer(TAG_DA_PARTE[parte]);
  if (alvo.includes('editorial')) vencer(TAG_NOTICIAS_DO_PORTAL);
  if (alvo.some((parte) => parte === 'acervo' || parte === 'agenda' || parte === 'editorial')) {
    vencer(TAG_ACERVO_DO_PORTAL);
  }
}

/** Notícias ou Palavras mudaram fora de uma publicação no Site (ex.: rascunho, agendamento). */
export function invalidarNoticiasDoPortal(): void {
  vencer(TAG_NOTICIAS_DO_PORTAL);
}

/** Acervo mudou sem mexer no Site (ex.: item restrito aos Irmãos). */
export function invalidarAcervoDoPortal(): void {
  vencer(TAG_ACERVO_DO_PORTAL);
}

/** Publicações dos Irmãos no Portal (lista e cartão do Início). */
export const TAG_PUBLICACOES_DO_PORTAL = 'portal:publicacoes';

/** Publicação mudou: vence a lista do Portal e a página do site. */
export function invalidarPublicacoes(): void {
  vencer(TAG_PUBLICACOES_DO_PORTAL);
  vencer(TAG_DA_PARTE.publicacoes);
}
