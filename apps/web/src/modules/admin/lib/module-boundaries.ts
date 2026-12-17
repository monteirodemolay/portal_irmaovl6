/**
 * Fronteira dos módulos apartados futuros.
 *
 * O núcleo atual não conhece módulo futuro e nenhum módulo futuro pode
 * alterar coleção do núcleo. A ligação permitida é somente pelo banco:
 * leitura mínima das chaves estáveis e escrita apenas em coleção própria,
 * sempre com tenantId e auditoria própria.
 *
 * Registro vazio de propósito: nenhum módulo futuro foi criado nesta etapa.
 */
export interface SeparateModuleBoundary {
  key: string;
  /** Coleções próprias do módulo. Nunca coleção do núcleo. */
  ownCollections: readonly string[];
  /** Chaves do núcleo que o módulo pode ler para se ligar. */
  coreKeysRead: readonly ('tenantId' | 'memberId' | 'boardTermId' | 'eventId')[];
}

export const SEPARATE_MODULES: readonly SeparateModuleBoundary[] = [];
