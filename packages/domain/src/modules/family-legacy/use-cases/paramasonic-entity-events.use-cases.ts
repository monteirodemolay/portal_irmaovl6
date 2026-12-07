import type { AccessLevel, EventKind } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  err,
  ok,
  type Result,
} from '../../../shared/result';
import type { Event } from '../../agenda/entities/event.entity';
import type { IEventRepository } from '../../agenda/repositories/event.repository';
import type { IBoardTermRepository } from '../../governance/repositories/board-term.repository';
import { canManageParamasonicEntity } from '../lib/can-manage-paramasonic-entity';
import type { ParamasonicEntity } from '../entities/paramasonic-entity.entity';
import type { IParamasonicEntityRepository } from '../repositories/paramasonic-entity.repository';

/** Tipos que fazem sentido para uma entidade. Sessão e Recesso são da Loja. */
export const PARAMASONIC_EVENT_KINDS = ['evento', 'curso', 'palestra', 'confraternizacao'] as const;
/** Entidade nunca publica evento restrito à Administração da Loja. */
export const PARAMASONIC_EVENT_ACCESS = ['publico', 'irmaos', 'membros_loja'] as const;

export interface ParamasonicEntityEventDeps {
  eventRepository: IEventRepository;
  boardTermRepository: IBoardTermRepository;
  paramasonicEntityRepository: IParamasonicEntityRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

async function loadManagedEntity(
  deps: ParamasonicEntityEventDeps,
  ctx: AuthContext,
  entityId: string,
): Promise<Result<ParamasonicEntity>> {
  const entity = await deps.paramasonicEntityRepository.findById(entityId);
  if (!entity || entity.tenantId !== ctx.tenantId || entity.deletedAt) {
    return err(new NotFoundError('ParamasonicEntity', entityId));
  }
  if (!canManageParamasonicEntity(ctx, entity)) {
    return err(new ForbiddenError('paramasonicEntity:not-a-manager'));
  }
  return ok(entity);
}

export interface CreateParamasonicEntityEventInput {
  entityId: string;
  tipo: (typeof PARAMASONIC_EVENT_KINDS)[number];
  titulo: string;
  descricao: string | null;
  local: string;
  dataInicio: Date;
  dataFim: Date | null;
  nivelAcesso: (typeof PARAMASONIC_EVENT_ACCESS)[number];
  exigeConfirmacaoPresenca: boolean;
}

/**
 * Gestor da entidade (ou a Administração) cria um evento na agenda da própria
 * entidade. O contexto e a entidade são gravados pelo caso de uso, nunca pelo
 * formulário. Não exige `event:create`, que é da agenda da Loja.
 */
export class CreateParamasonicEntityEventUseCase {
  constructor(private readonly deps: ParamasonicEntityEventDeps) {}

  async execute(
    ctx: AuthContext,
    input: CreateParamasonicEntityEventInput,
  ): Promise<Result<Event>> {
    const loaded = await loadManagedEntity(this.deps, ctx, input.entityId);
    if (!loaded.ok) return loaded;
    if (!loaded.value.modules.agenda) {
      return err(new ValidationError('A agenda desta entidade está desativada.'));
    }
    if (!(PARAMASONIC_EVENT_KINDS as readonly string[]).includes(input.tipo)) {
      return err(new ValidationError('Tipo de evento inválido para uma entidade.'));
    }
    if (!(PARAMASONIC_EVENT_ACCESS as readonly string[]).includes(input.nivelAcesso)) {
      return err(new ValidationError('Nível de acesso inválido.'));
    }
    const titulo = input.titulo.trim();
    if (titulo.length < 3) return err(new ValidationError('Informe o título do evento.'));
    if (input.dataFim && input.dataFim <= input.dataInicio) {
      return err(new ValidationError('A data final deve ser posterior à data inicial.'));
    }

    const boardTerm = await this.deps.boardTermRepository.findByDate(
      ctx.tenantId,
      input.dataInicio,
    );
    const now = this.deps.clock.now();
    const event: Event = {
      id: this.deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      tipo: input.tipo as EventKind,
      agendaContext: 'paramaconica',
      paramasonicEntityId: input.entityId,
      titulo,
      descricao: input.descricao?.trim() || null,
      local: input.local.trim(),
      dataInicio: input.dataInicio,
      dataFim: input.dataFim,
      exigeConfirmacaoPresenca: input.exigeConfirmacaoPresenca,
      capacidadeMaxima: null,
      traje: null,
      chegadaSugerida: null,
      observacoes: null,
      arquivosRelacionados: [],
      boardTermId: boardTerm?.id ?? null,
      nivelAcesso: input.nivelAcesso as AccessLevel,
      exibirNaLinhaDoTempo: false,
      grau: null,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };
    await this.deps.eventRepository.create(event);
    return ok(event);
  }
}

/** Gestor da entidade remove (soft delete) um evento da própria entidade. */
export class RemoveParamasonicEntityEventUseCase {
  constructor(private readonly deps: ParamasonicEntityEventDeps) {}

  async execute(
    ctx: AuthContext,
    input: { entityId: string; eventId: string },
  ): Promise<Result<void>> {
    const loaded = await loadManagedEntity(this.deps, ctx, input.entityId);
    if (!loaded.ok) return loaded;
    const event = await this.deps.eventRepository.findById(input.eventId);
    if (
      !event ||
      event.tenantId !== ctx.tenantId ||
      event.deletedAt ||
      event.agendaContext !== 'paramaconica' ||
      event.paramasonicEntityId !== input.entityId
    ) {
      return err(new NotFoundError('Event', input.eventId));
    }
    const now = this.deps.clock.now();
    await this.deps.eventRepository.update({
      ...event,
      deletedAt: now,
      updatedAt: now,
      updatedBy: ctx.uid,
    });
    return ok(undefined);
  }
}
