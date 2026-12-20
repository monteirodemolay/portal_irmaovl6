import { eventLocationKey } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import { err, ok, ValidationError, type Result } from '../../../shared/result';
import type { EventLocation } from '../entities/event-location.entity';
import type { IEventLocationRepository } from '../repositories/event-location.repository';

export interface CreateEventLocationInput {
  nome: string;
  endereco: string | null;
}

export interface CreateEventLocationDeps {
  eventLocationRepository: IEventLocationRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

export const EVENT_LOCATION_NAME_MAX = 200;
export const EVENT_LOCATION_ADDRESS_MAX = 300;

export function cleanEventLocationInput(input: CreateEventLocationInput): Result<{
  nome: string;
  endereco: string | null;
}> {
  const nome = input.nome.trim().replace(/\s+/g, ' ');
  const endereco = input.endereco?.trim().replace(/\s+/g, ' ') || null;
  if (!nome) return err(new ValidationError('Informe o nome do local.'));
  if (nome.length > EVENT_LOCATION_NAME_MAX) {
    return err(new ValidationError(`O nome do local passa de ${EVENT_LOCATION_NAME_MAX} letras.`));
  }
  if (endereco && endereco.length > EVENT_LOCATION_ADDRESS_MAX) {
    return err(new ValidationError(`O endereço passa de ${EVENT_LOCATION_ADDRESS_MAX} letras.`));
  }
  return ok({ nome, endereco });
}

/**
 * Inclui um local na lista. Se já existir um local com o mesmo nome
 * (ignorando acento, maiúscula e espaço), devolve esse local em vez de
 * duplicar; se ele estava arquivado, volta para a lista.
 */
export class CreateEventLocationUseCase {
  constructor(private readonly deps: CreateEventLocationDeps) {}

  async execute(ctx: AuthContext, input: CreateEventLocationInput): Promise<Result<EventLocation>> {
    requirePermission(ctx, 'event:create');
    const cleaned = cleanEventLocationInput(input);
    if (!cleaned.ok) return cleaned;
    const { nome, endereco } = cleaned.value;
    const now = this.deps.clock.now();

    const existing = (await this.deps.eventLocationRepository.listByTenant(ctx.tenantId)).find(
      (location) => eventLocationKey(location.nome) === eventLocationKey(nome),
    );
    if (existing) {
      if (existing.status !== 'archived' && (existing.endereco || !endereco)) return ok(existing);
      const restored: EventLocation = {
        ...existing,
        endereco: existing.endereco ?? endereco,
        status: 'active',
        ativo: true,
        updatedAt: now,
        updatedBy: ctx.uid,
      };
      await this.deps.eventLocationRepository.update(restored);
      return ok(restored);
    }

    const location: EventLocation = {
      id: this.deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      nome,
      endereco,
      padrao: false,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };
    await this.deps.eventLocationRepository.create(location);
    return ok(location);
  }
}
