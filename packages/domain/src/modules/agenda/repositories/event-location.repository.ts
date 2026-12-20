import type { EventLocation } from '../entities/event-location.entity';

export interface IEventLocationRepository {
  findById(id: string): Promise<EventLocation | null>;
  /** Todos os locais do tenant, arquivados inclusive (sem os excluídos). */
  listByTenant(tenantId: string): Promise<EventLocation[]>;
  /** Grava pelo `id`; repetir com o mesmo `id` não duplica (carga inicial). */
  create(location: EventLocation): Promise<void>;
  update(location: EventLocation): Promise<void>;
}
