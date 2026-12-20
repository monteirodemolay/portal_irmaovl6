import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { err, NotFoundError, ok, ValidationError, type Result } from '../../../shared/result';
import type { EventLocation } from '../entities/event-location.entity';
import type { IEventLocationRepository } from '../repositories/event-location.repository';

export interface ArchiveEventLocationDeps {
  eventLocationRepository: IEventLocationRepository;
  clock: IClock;
}

/**
 * Arquiva (tira da lista) ou devolve um local à lista. Os eventos que já
 * usam o local não mudam. O Templo, local padrão, não pode ser arquivado.
 */
export class ArchiveEventLocationUseCase {
  constructor(private readonly deps: ArchiveEventLocationDeps) {}

  async execute(
    ctx: AuthContext,
    input: { id: string; arquivar: boolean },
  ): Promise<Result<EventLocation>> {
    requirePermission(ctx, 'event:update');
    const current = await this.deps.eventLocationRepository.findById(input.id);
    if (!current || current.tenantId !== ctx.tenantId || current.deletedAt !== null) {
      return err(new NotFoundError('Local', input.id));
    }
    if (input.arquivar && current.padrao) {
      return err(new ValidationError('O Templo é o local padrão e não pode ser arquivado.'));
    }
    const location: EventLocation = {
      ...current,
      status: input.arquivar ? 'archived' : 'active',
      ativo: !input.arquivar,
      updatedAt: this.deps.clock.now(),
      updatedBy: ctx.uid,
    };
    await this.deps.eventLocationRepository.update(location);
    return ok(location);
  }
}
