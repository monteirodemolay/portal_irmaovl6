import type { PageRequest, PageResult } from '../../../shared/pagination';
import type { ArchiveItem } from '../entities/archive-item.entity';

export interface IArchiveItemRepository {
  /** Tudo o que está vinculado a estes acontecimentos, sem os excluídos. */
  listByEventIds(tenantId: string, eventIds: string[]): Promise<ArchiveItem[]>;
  findById(id: string): Promise<ArchiveItem | null>;
  /** Todos os itens do tenant (não excluídos), paginados — uso administrativo. */
  findByTenant(tenantId: string, page: PageRequest): Promise<PageResult<ArchiveItem>>;
  /**
   * Todos os itens vinculados a um Evento (não excluídos) — usado pelo
   * Acervo do Evento e, com o mesmo `eventId` da data de iniciação/
   * elevação/exaltação, como checagem de idempotência por
   * `CreateInitiationArchiveItemUseCase`/`CreateElevationArchiveItemUseCase`/
   * `CreateExaltationArchiveItemUseCase` (acham, entre os itens do Evento,
   * o que já tem `origemIniciacaoMemberIds`/etc. preenchido, pra
   * acrescentar o Irmão à mesma sessão em vez de criar um item novo).
   */
  findByEventId(eventId: string): Promise<ArchiveItem[]>;
  /**
   * Todos os itens do tenant (não excluídos) vinculados a uma Gestão
   * (`boardTermId`, preenchido na criação a partir da Gestão vigente na
   * data do Evento) — usado pela página da Gestão pra listar as sessões de
   * Iniciação/Elevação/Exaltação (`origemIniciacaoMemberIds`/etc.) que
   * aconteceram durante aquele período.
   */
  findByBoardTermId(boardTermId: string): Promise<ArchiveItem[]>;
  /** Lixeira administrativa (Fase 3) — itens do tenant com `deletedAt` preenchido. */
  findDeletedByTenant(tenantId: string, page: PageRequest): Promise<PageResult<ArchiveItem>>;
  /**
   * Itens agendados (`publicarEm` preenchido e já vencido) e ainda não
   * publicados — Fase B "Publicação avançada"
   * (`PublishScheduledArchiveItemsUseCase`). Só retorna itens em
   * `pronto_para_publicar` (nunca `rascunho`, mesmo com `publicarEm`
   * vencido — o checklist de pendências continua a mesma barreira).
   */
  findScheduledForPublication(tenantId: string, now: Date): Promise<ArchiveItem[]>;
  /** Total de itens do tenant (não excluídos) — Fase C, tile "Itens no Acervo VL6" do Painel administrativo. */
  countByTenant(tenantId: string): Promise<number>;
  /** Total de itens publicados do tenant (não excluídos) — Fase C, métricas. */
  countPublishedByTenant(tenantId: string): Promise<number>;
  create(item: ArchiveItem): Promise<void>;
  update(item: ArchiveItem): Promise<void>;
  /** Lixeira — soft delete (`deletedAt` preenchido), nunca exclusão física. */
  softDelete(id: string, deletedAt: Date, updatedBy: string): Promise<void>;
  /** Lixeira — restauração, limpa `deletedAt`. */
  restore(id: string, updatedBy: string): Promise<void>;
  /** Incremento atômico do contador de visualizações — Fase C, nunca via read-modify-write. */
  incrementViews(id: string): Promise<void>;
}
