import 'server-only';
import type { AuthContext } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import type { EventLocationOption } from '../actions/event-location-actions';

/** Locais ativos da lista (Templo primeiro), no formato do campo Local do evento. */
export async function loadEventLocationOptions(
  c: ServerContainer,
  ctx: AuthContext,
): Promise<EventLocationOption[]> {
  const locations = await c.useCases.listEventLocations.execute(ctx);
  return locations.map(({ id, nome, endereco, padrao }) => ({ id, nome, endereco, padrao }));
}
