import { describe, expect, it } from 'vitest';
import { VL6_LODGE_LOCATION, VL6_TEMPLE_LOCATION } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { ForbiddenError } from '../../../shared/result';
import {
  FixedClock,
  InMemoryEventLocationRepository,
  InMemoryEventRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { Event } from '../entities/event.entity';
import { ArchiveEventLocationUseCase } from './archive-event-location.use-case';
import { CreateEventLocationUseCase } from './create-event-location.use-case';
import { ListEventLocationsUseCase } from './list-event-locations.use-case';
import { UpdateEventLocationUseCase } from './update-event-location.use-case';

const admin: AuthContext = {
  uid: 'a1',
  tenantId: 't1',
  roleId: 'r',
  permissions: ['event:manage'],
};
const irmao: AuthContext = { uid: 'm1', tenantId: 't1', roleId: 'r', permissions: ['event:read'] };

function buildEvent(id: string, local: string, overrides: Partial<Event> = {}): Event {
  return {
    id,
    tenantId: 't1',
    tipo: 'sessao',
    titulo: 'Sessão',
    descricao: null,
    local,
    dataInicio: new Date('2026-06-01T20:00:00'),
    dataFim: null,
    exigeConfirmacaoPresenca: false,
    capacidadeMaxima: null,
    traje: null,
    chegadaSugerida: null,
    observacoes: null,
    arquivosRelacionados: [],
    boardTermId: null,
    nivelAcesso: 'irmaos',
    exibirNaLinhaDoTempo: true,
    grau: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    createdBy: 'a1',
    updatedBy: 'a1',
    deletedAt: null,
    status: 'active',
    ativo: true,
    ...overrides,
  };
}

function build() {
  const eventLocationRepository = new InMemoryEventLocationRepository();
  const eventRepository = new InMemoryEventRepository();
  const clock = new FixedClock(new Date('2026-12-20T00:00:00Z'));
  const idGenerator = new SequentialIdGenerator();
  return {
    eventLocationRepository,
    eventRepository,
    list: new ListEventLocationsUseCase({ eventLocationRepository, eventRepository, clock }),
    create: new CreateEventLocationUseCase({ eventLocationRepository, clock, idGenerator }),
    update: new UpdateEventLocationUseCase({ eventLocationRepository, eventRepository, clock }),
    archive: new ArchiveEventLocationUseCase({ eventLocationRepository, clock }),
  };
}

describe('Locais dos eventos', () => {
  it('monta a lista na primeira leitura com o Templo e os locais já usados, sem repetir', async () => {
    const t = build();
    await t.eventRepository.create(buildEvent('e1', VL6_TEMPLE_LOCATION));
    await t.eventRepository.create(buildEvent('e2', 'Salão Paroquial'));
    await t.eventRepository.create(buildEvent('e3', ' salao   paroquial '));
    await t.eventRepository.create(buildEvent('e4', VL6_LODGE_LOCATION, { tipo: 'recesso' }));

    const lista = await t.list.execute(irmao);

    expect(lista.map((l) => l.nome)).toEqual([VL6_TEMPLE_LOCATION, 'Salão Paroquial']);
    expect(lista[0]!.padrao).toBe(true);
    const again = await t.list.execute(irmao);
    expect(again).toHaveLength(2);
    expect((await t.eventRepository.findById('e2'))!.local).toBe('Salão Paroquial');
  });

  it('não deixa quem só lê incluir local', async () => {
    const t = build();
    await expect(t.create.execute(irmao, { nome: 'Clube', endereco: null })).rejects.toThrow(
      ForbiddenError,
    );
  });

  it('inclui local novo e não duplica nome igual', async () => {
    const t = build();
    await t.list.execute(admin);
    const novo = await t.create.execute(admin, { nome: ' Clube  Campestre ', endereco: null });
    expect(novo.ok && novo.value.nome).toBe('Clube Campestre');
    const repetido = await t.create.execute(admin, { nome: 'clube campestre', endereco: null });
    expect(repetido.ok && novo.ok && repetido.value.id === novo.value.id).toBe(true);
    expect(await t.list.execute(admin)).toHaveLength(2);
  });

  it('corrigir o nome atualiza os eventos que usam o local, sem mexer na data de atualização', async () => {
    const t = build();
    await t.eventRepository.create(buildEvent('e1', 'Salao Paroquial'));
    const [, salao] = await t.list.execute(admin);
    const result = await t.update.execute(admin, {
      id: salao!.id,
      nome: 'Salão Paroquial São José',
      endereco: 'Rua A, 10, Rio Verde, GO',
    });
    expect(result.ok && result.value.eventosAtualizados).toBe(1);
    const evento = await t.eventRepository.findById('e1');
    expect(evento!.local).toBe('Salão Paroquial São José');
    expect(evento!.updatedAt).toEqual(new Date('2026-01-01'));
  });

  it('não junta o Templo padrão a outro local', async () => {
    const t = build();
    await t.eventRepository.create(buildEvent('e1', 'Clube'));
    const [templo] = await t.list.execute(admin);
    const result = await t.update.execute(admin, { id: templo!.id, nome: 'clube', endereco: null });
    expect(result.ok).toBe(false);
  });

  it('nome de outro local junta os dois: eventos passam ao que existe e este é arquivado', async () => {
    const t = build();
    await t.eventRepository.create(buildEvent('e1', 'Templo da Loja nº 6'));
    await t.eventRepository.create(buildEvent('e2', VL6_TEMPLE_LOCATION));
    const lista = await t.list.execute(admin);
    const repetido = lista.find((l) => l.nome === 'Templo da Loja nº 6')!;
    const result = await t.update.execute(admin, {
      id: repetido.id,
      nome: VL6_TEMPLE_LOCATION,
      endereco: null,
    });
    expect(result.ok && result.value.juntadoA).toBe(VL6_TEMPLE_LOCATION);
    expect(result.ok && result.value.eventosAtualizados).toBe(1);
    expect((await t.eventRepository.findById('e1'))!.local).toBe(VL6_TEMPLE_LOCATION);
    expect((await t.list.execute(admin)).map((l) => l.nome)).toEqual([VL6_TEMPLE_LOCATION]);
  });

  it('arquiva local comum, mas não o Templo', async () => {
    const t = build();
    await t.eventRepository.create(buildEvent('e1', 'Clube'));
    const [templo, clube] = await t.list.execute(admin);
    expect((await t.archive.execute(admin, { id: templo!.id, arquivar: true })).ok).toBe(false);
    expect((await t.archive.execute(admin, { id: clube!.id, arquivar: true })).ok).toBe(true);
    expect((await t.list.execute(admin)).map((l) => l.nome)).toEqual([VL6_TEMPLE_LOCATION]);
    expect(await t.list.execute(admin, { incluirArquivados: true })).toHaveLength(2);
    expect((await t.eventRepository.findById('e1'))!.local).toBe('Clube');
    const volta = await t.create.execute(admin, { nome: 'Clube', endereco: null });
    expect(volta.ok && volta.value.status).toBe('active');
  });
});
