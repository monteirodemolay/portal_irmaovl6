import { eventLocationKey, VL6_LODGE_LOCATION, VL6_TEMPLE_LOCATION } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { isEventLocationArchived, type EventLocation } from '../entities/event-location.entity';
import type { IEventLocationRepository } from '../repositories/event-location.repository';
import type { IEventRepository } from '../repositories/event.repository';

export interface ListEventLocationsDeps {
  eventLocationRepository: IEventLocationRepository;
  eventRepository: IEventRepository;
  clock: IClock;
}

/** `id` fixo da carga inicial: repetir a carga não duplica o local. */
export function seedEventLocationId(tenantId: string, nome: string): string {
  const slug = eventLocationKey(nome)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return `${tenantId}__${slug || 'local'}`;
}

/** Templo primeiro; os demais em ordem alfabética. */
export function sortEventLocations(locations: EventLocation[]): EventLocation[] {
  return [...locations].sort((a, b) => {
    if (a.padrao !== b.padrao) return a.padrao ? -1 : 1;
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
}

/**
 * Lista de Locais dos eventos. Na primeira leitura de um tenant sem lista,
 * monta a lista com o Templo (padrão) e com cada local diferente já usado
 * nos eventos gravados. Nenhum evento é alterado.
 */
export class ListEventLocationsUseCase {
  constructor(private readonly deps: ListEventLocationsDeps) {}

  async execute(
    ctx: AuthContext,
    options: { incluirArquivados?: boolean } = {},
  ): Promise<EventLocation[]> {
    requirePermission(ctx, 'event:read');
    let all = await this.deps.eventLocationRepository.listByTenant(ctx.tenantId);
    if (all.length === 0) all = await this.seed(ctx);
    const visible = options.incluirArquivados
      ? all
      : all.filter((location) => !isEventLocationArchived(location));
    return sortEventLocations(visible);
  }

  private async seed(ctx: AuthContext): Promise<EventLocation[]> {
    const used = await this.deps.eventRepository.listDistinctLocations(ctx.tenantId);
    const templeKey = eventLocationKey(VL6_TEMPLE_LOCATION);
    const skip = new Set([eventLocationKey(VL6_LODGE_LOCATION), '']);
    const names = new Map<string, string>([[templeKey, VL6_TEMPLE_LOCATION]]);
    for (const raw of used) {
      const nome = raw.trim().replace(/\s+/g, ' ');
      const key = eventLocationKey(nome);
      if (skip.has(key) || names.has(key)) continue;
      names.set(key, nome);
    }

    const now = this.deps.clock.now();
    const created: EventLocation[] = [];
    for (const [key, nome] of names) {
      const location: EventLocation = {
        id: seedEventLocationId(ctx.tenantId, nome),
        tenantId: ctx.tenantId,
        nome,
        endereco: null,
        padrao: key === templeKey,
        createdAt: now,
        updatedAt: now,
        createdBy: ctx.uid,
        updatedBy: ctx.uid,
        deletedAt: null,
        status: 'active',
        ativo: true,
      };
      await this.deps.eventLocationRepository.create(location);
      created.push(location);
    }
    return created;
  }
}
