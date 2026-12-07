import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import { ForbiddenError, ValidationError } from '../../../shared/result';
import {
  FixedClock,
  InMemoryBoardTermRepository,
  InMemoryEventRepository,
  InMemoryParamasonicEntityRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { ParamasonicEntity } from '../entities/paramasonic-entity.entity';
import {
  CreateParamasonicEntityEventUseCase,
  RemoveParamasonicEntityEventUseCase,
} from './paramasonic-entity-events.use-cases';

const base = {
  tenantId: 't1',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  createdBy: 'u',
  updatedBy: 'u',
  deletedAt: null,
  status: 'active' as const,
  ativo: true,
};
const manager: AuthContext = {
  uid: 'gestor',
  tenantId: 't1',
  roleId: 'r',
  permissions: ['paramasonicEntity:read'],
};
const other: AuthContext = { ...manager, uid: 'outro' };

async function setup(agenda = true) {
  const entities = new InMemoryParamasonicEntityRepository();
  await entities.create({
    ...base,
    id: 'e1',
    kind: 'demolay',
    name: 'Capítulo X',
    shortName: 'DeMolays',
    unitNumber: null,
    parentUnitName: 'Loja',
    situacao: 'ativa',
    crestUrl: null,
    logoUrl: null,
    modules: { people: true, agenda, content: true, publicPage: true },
    managerUserIds: ['gestor'],
  } as ParamasonicEntity);
  const deps = {
    eventRepository: new InMemoryEventRepository(),
    boardTermRepository: new InMemoryBoardTermRepository(),
    paramasonicEntityRepository: entities,
    clock: new FixedClock(new Date('2026-12-07T00:00:00Z')),
    idGenerator: new SequentialIdGenerator(),
  };
  return deps;
}

const input = {
  entityId: 'e1',
  tipo: 'evento' as const,
  titulo: 'Reunião ordinária',
  descricao: null,
  local: 'Sede',
  dataInicio: new Date('2026-12-20T19:00:00Z'),
  dataFim: null,
  nivelAcesso: 'publico' as const,
  exigeConfirmacaoPresenca: false,
};

describe('eventos da entidade paramaçônica', () => {
  it('gestor cria evento já vinculado à entidade', async () => {
    const deps = await setup();
    const r = await new CreateParamasonicEntityEventUseCase(deps).execute(manager, input);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.agendaContext).toBe('paramaconica');
      expect(r.value.paramasonicEntityId).toBe('e1');
      expect(r.value.createdBy).toBe('gestor');
    }
  });

  it('quem não é gestor não cria', async () => {
    const deps = await setup();
    const r = await new CreateParamasonicEntityEventUseCase(deps).execute(other, input);
    expect(!r.ok && r.error).toBeInstanceOf(ForbiddenError);
  });

  it('recusa agenda desativada, data final anterior e nível administração', async () => {
    const off = await setup(false);
    const a = await new CreateParamasonicEntityEventUseCase(off).execute(manager, input);
    expect(!a.ok && a.error).toBeInstanceOf(ValidationError);
    const deps = await setup();
    const uc = new CreateParamasonicEntityEventUseCase(deps);
    const b = await uc.execute(manager, { ...input, dataFim: new Date('2026-12-20T18:00:00Z') });
    expect(!b.ok && b.error).toBeInstanceOf(ValidationError);
    const c = await uc.execute(manager, { ...input, nivelAcesso: 'administracao' as never });
    expect(!c.ok && c.error).toBeInstanceOf(ValidationError);
  });

  it('gestor remove só evento da própria entidade', async () => {
    const deps = await setup();
    const created = await new CreateParamasonicEntityEventUseCase(deps).execute(manager, input);
    if (!created.ok) throw new Error('setup');
    const rm = new RemoveParamasonicEntityEventUseCase(deps);
    const denied = await rm.execute(other, { entityId: 'e1', eventId: created.value.id });
    expect(!denied.ok && denied.error).toBeInstanceOf(ForbiddenError);
    const ok = await rm.execute(manager, { entityId: 'e1', eventId: created.value.id });
    expect(ok.ok).toBe(true);
    const ev = await deps.eventRepository.findById(created.value.id);
    expect(ev?.deletedAt).not.toBeNull();
  });
});
