import type { BaseEntity } from '../../../shared/base-entity';

/**
 * Local cadastrado para os eventos da Loja (decisão de Luís, 19/12/2026).
 * O evento continua gravando o nome do local em `Event.local`; esta lista
 * serve para escolher o local no cadastro do evento sem digitar de novo.
 * Arquivar (`status: 'archived'`) tira o local da lista sem mexer nos
 * eventos que já o usam. O local `padrao` (Templo) não pode ser arquivado.
 */
export interface EventLocation extends BaseEntity {
  nome: string;
  endereco: string | null;
  padrao: boolean;
}

export function isEventLocationArchived(location: Pick<EventLocation, 'status'>): boolean {
  return location.status === 'archived';
}
