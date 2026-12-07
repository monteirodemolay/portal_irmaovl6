import { describe, expect, it } from 'vitest';
import type { Event, GalleryMedia, ParamasonicEntity } from '@vl6/domain';
import { buildPublicEntities } from './public-entities';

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

function entity(over: Partial<ParamasonicEntity> = {}): ParamasonicEntity {
  return {
    ...base,
    id: 'e1',
    kind: 'demolay',
    name: 'Capítulo Guardiões da Vigilância',
    shortName: 'DeMolays',
    unitNumber: null,
    parentUnitName: 'Loja Verdadeira Luz nº 06',
    situacao: 'ativa',
    crestUrl: null,
    logoUrl: null,
    modules: { people: true, agenda: true, content: true, publicPage: true },
    managerUserIds: ['secreto'],
    ...over,
  } as ParamasonicEntity;
}

function event(over: Partial<Event> = {}): Event {
  return {
    ...base,
    id: 'ev1',
    tipo: 'evento',
    agendaContext: 'paramaconica',
    paramasonicEntityId: 'e1',
    titulo: 'Iniciação',
    descricao: null,
    local: 'Templo',
    dataInicio: new Date('2027-01-10T19:00:00Z'),
    dataFim: null,
    nivelAcesso: 'publico',
    ...over,
  } as unknown as Event;
}

const now = new Date('2026-12-06T00:00:00Z');

describe('buildPublicEntities', () => {
  it('só publica entidade com página pública habilitada e não inativa', () => {
    const out = buildPublicEntities(
      [
        entity(),
        entity({
          id: 'e2',
          modules: { people: true, agenda: true, content: true, publicPage: false },
        }),
        entity({ id: 'e3', situacao: 'inativa' }),
      ],
      [],
      now,
    );
    expect(out.map((e) => e.id)).toEqual(['e1']);
  });

  it('inclui só agenda pública, futura e da própria entidade', () => {
    const out = buildPublicEntities(
      [entity()],
      [
        event(),
        event({ id: 'ev2', nivelAcesso: 'irmaos' }),
        event({ id: 'ev3', paramasonicEntityId: 'outra' }),
        event({ id: 'ev4', dataInicio: new Date('2026-01-01T00:00:00Z') }),
      ],
      now,
    );
    expect(out[0]?.agenda.map((a) => a.id)).toEqual(['ev1']);
  });

  it('não vaza gestores nem dados de integrantes', () => {
    const json = JSON.stringify(buildPublicEntities([entity()], [event()], now));
    expect(json).not.toContain('secreto');
    expect(json).not.toContain('managerUserIds');
  });

  it('lista os núcleos da entidade', () => {
    const out = buildPublicEntities([entity()], [], now);
    expect(out[0]?.nucleos.map((n) => n.chave)).toEqual(['escudeiros', 'demolay', 'senior']);
  });

  it('só inclui foto publicada, autorizada e liberada para o site', () => {
    const photo = (over: Record<string, unknown>) =>
      ({
        ...base,
        id: 'p1',
        albumId: 'a',
        tipo: 'foto',
        url: 'https://blob/1.jpg',
        urlMiniatura: null,
        ordem: 0,
        legenda: 'Reunião',
        imageAuthorization: {
          kind: 'responsavel_legal',
          declaredBy: 'u',
          declaredAt: '2026-12-01',
          observacao: null,
        },
        publicationState: 'publicado',
        publicarNoSite: true,
        ...over,
      }) as unknown as GalleryMedia;
    const photos = new Map([
      [
        'e1',
        [
          photo({}),
          photo({ id: 'p2', publicationState: 'rascunho' }),
          photo({ id: 'p3', publicarNoSite: false }),
          photo({ id: 'p4', imageAuthorization: null }),
        ],
      ],
    ]);
    const out = buildPublicEntities([entity()], [], now, photos);
    expect(out[0]?.fotos.map((f) => f.id)).toEqual(['p1']);
  });
});
