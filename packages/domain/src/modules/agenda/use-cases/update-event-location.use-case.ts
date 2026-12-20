import { eventLocationKey } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { ConflictError, err, NotFoundError, ok, type Result } from '../../../shared/result';
import type { EventLocation } from '../entities/event-location.entity';
import type { IEventLocationRepository } from '../repositories/event-location.repository';
import type { IEventRepository } from '../repositories/event.repository';
import { cleanEventLocationInput } from './create-event-location.use-case';

export interface UpdateEventLocationInput {
  id: string;
  nome: string;
  endereco: string | null;
}

export interface UpdateEventLocationDeps {
  eventLocationRepository: IEventLocationRepository;
  eventRepository: IEventRepository;
  clock: IClock;
}

/**
 * Corrige nome ou endereço de um local. Quando o nome muda, os eventos que
 * usam o nome antigo passam a mostrar o novo (decisão de Luís, 19/12/2026).
 * Se o nome novo for o de outro local da lista, os dois são juntados: os
 * eventos passam ao local que já existe e este é arquivado (20/12/2026).
 */
export class UpdateEventLocationUseCase {
  constructor(private readonly deps: UpdateEventLocationDeps) {}

  async execute(
    ctx: AuthContext,
    input: UpdateEventLocationInput,
  ): Promise<Result<{ location: EventLocation; eventosAtualizados: number; juntadoA?: string }>> {
    requirePermission(ctx, 'event:update');
    const current = await this.deps.eventLocationRepository.findById(input.id);
    if (!current || current.tenantId !== ctx.tenantId || current.deletedAt !== null) {
      return err(new NotFoundError('Local', input.id));
    }
    const cleaned = cleanEventLocationInput(input);
    if (!cleaned.ok) return cleaned;
    const { nome, endereco } = cleaned.value;

    const renamed = nome !== current.nome;
    if (renamed && eventLocationKey(nome) !== eventLocationKey(current.nome)) {
      const others = await this.deps.eventLocationRepository.listByTenant(ctx.tenantId);
      const target = others.find(
        (o) => o.id !== current.id && eventLocationKey(o.nome) === eventLocationKey(nome),
      );
      if (target) {
        // Mesmo local com dois nomes: junta neste que já existe. Os eventos
        // passam ao nome dele e este sai da lista (fica arquivado).
        if (current.padrao) {
          return err(
            new ConflictError(
              `Já existe o local “${target.nome}”. O Templo padrão não pode ser juntado a outro local.`,
            ),
          );
        }
        const now = this.deps.clock.now();
        const restoredTarget: EventLocation =
          target.status === 'archived'
            ? { ...target, status: 'active', ativo: true, updatedAt: now, updatedBy: ctx.uid }
            : target;
        if (restoredTarget !== target) {
          await this.deps.eventLocationRepository.update(restoredTarget);
        }
        await this.deps.eventLocationRepository.update({
          ...current,
          status: 'archived',
          ativo: false,
          updatedAt: now,
          updatedBy: ctx.uid,
        });
        const eventosAtualizados = await this.deps.eventRepository.renameLocation(
          ctx.tenantId,
          current.nome,
          target.nome,
        );
        return ok({ location: restoredTarget, eventosAtualizados, juntadoA: target.nome });
      }
    }

    const location: EventLocation = {
      ...current,
      nome,
      endereco,
      updatedAt: this.deps.clock.now(),
      updatedBy: ctx.uid,
    };
    await this.deps.eventLocationRepository.update(location);
    const eventosAtualizados = renamed
      ? await this.deps.eventRepository.renameLocation(ctx.tenantId, current.nome, nome)
      : 0;
    return ok({ location, eventosAtualizados });
  }
}
