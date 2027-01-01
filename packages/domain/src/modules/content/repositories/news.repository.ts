import type { PageRequest, PageResult } from '../../../shared/pagination';
import type { News } from '../entities/news.entity';

export interface INewsRepository {
  /** Tudo o que está vinculado a estes acontecimentos, sem os excluídos. */
  listByEventIds(tenantId: string, eventIds: string[]): Promise<News[]>;
  findById(id: string): Promise<News | null>;
  findPublishedBySlug(tenantId: string, slug: string): Promise<News | null>;
  existsBySlug(tenantId: string, slug: string): Promise<boolean>;
  listPublished(tenantId: string, page: PageRequest): Promise<PageResult<News>>;
  listAll(tenantId: string, page: PageRequest): Promise<PageResult<News>>;
  /** Matérias publicadas que alguém marcou para entrar em uma biografia. */
  listParaBiografias(tenantId: string): Promise<News[]>;
  /**
   * Só as matérias ainda não publicadas e não excluídas (rascunhos e
   * Palavras agendadas). Leve: não lê as publicadas.
   */
  listUnpublished(tenantId: string): Promise<News[]>;
  /** Aba "Concluídos" do admin — sem critério natural de conclusão, só excluídas. */
  listConcluded(tenantId: string, page: PageRequest): Promise<PageResult<News>>;
  create(news: News): Promise<void>;
  update(news: News): Promise<void>;
  incrementViews(id: string): Promise<void>;
  /** Exclusão física — nunca chamado sem o item já ter passado por soft delete. */
  hardDelete(id: string): Promise<void>;
}
