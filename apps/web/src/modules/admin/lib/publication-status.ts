/**
 * Vocabulário único de situação de um conteúdo nas listas do painel:
 * Rascunho (não aparece no Portal), Publicado (aparece) e Encerrado (já foi ao
 * ar e saiu: venceu o prazo ou foi desativado). É só apresentação; os campos
 * de dados de cada tipo não mudam.
 */
export type PublicationState = 'rascunho' | 'publicado' | 'encerrado';

export const PUBLICATION_STATE_LABEL: Record<PublicationState, string> = {
  rascunho: 'Rascunho',
  publicado: 'Publicado',
  encerrado: 'Encerrado',
};

/** Aviso e notícia: `publicado`, com prazo de expiração opcional. */
export function publicationStateOf(
  item: { publicado: boolean; dataExpiracao?: Date | null },
  now: Date = new Date(),
): PublicationState {
  if (!item.publicado) return 'rascunho';
  if (item.dataExpiracao && item.dataExpiracao.getTime() < now.getTime()) return 'encerrado';
  return 'publicado';
}

/**
 * Frase e link: nascem ativos (já no ar). Desativar tira do ar, ou seja,
 * Encerrado; não existe rascunho nesses tipos.
 */
export function activeStateOf(active: boolean): PublicationState {
  return active ? 'publicado' : 'encerrado';
}

/**
 * Acervo e comunicação têm etapas internas (em preparação, aguardando
 * aprovação, pronta). Para quem publica, só importa se já está no ar.
 */
export function pipelineStateOf(status: string): PublicationState {
  if (status === 'published') return 'publicado';
  if (status === 'archived') return 'encerrado';
  return 'rascunho';
}
