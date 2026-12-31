import { describe, expect, it } from 'vitest';
import type { ArchiveItem, Event, News } from '@vl6/domain';
import {
  destinosNoAr,
  ficaEmRascunho,
  fraseDosDestinos,
  NENHUM_DESTINO,
  normalizarDestinos,
  principal,
} from './destinos';
import { contarArquivos } from './arquivos';
import { gruposRepetidos } from './grupos-repetidos';
import { oQueFalta, ordenarParaContinuar } from './linha';

const dia = (n: number) => new Date(Date.UTC(2027, 0, n, 15));

describe('onde sai', () => {
  it('Site depende das Notícias, e notificação depende do aviso', () => {
    expect(
      normalizarDestinos({ ...NENHUM_DESTINO, agenda: true, site: true, notificarIrmaos: true }),
    ).toEqual({ ...NENHUM_DESTINO, agenda: true });
  });
  it('sem lugar nenhum, fica rascunho e a frase diz isso', () => {
    expect(ficaEmRascunho(NENHUM_DESTINO)).toBe(true);
    expect(fraseDosDestinos(NENHUM_DESTINO)).toContain('rascunho');
    expect(fraseDosDestinos({ ...NENHUM_DESTINO, agenda: true, noticia: true })).toBe(
      'Sai na Agenda e nas Notícias do Portal. Ninguém recebe notificação.',
    );
  });
  it('acontecimento antigo, sem os campos novos, está na Agenda', () => {
    const base = { news: null, aviso: null, acervo: [] };
    expect(destinosNoAr({ ...base, event: {} as Event }).agenda).toBe(true);
    expect(destinosNoAr({ ...base, event: { rascunho: true } as Event }).agenda).toBe(false);
    expect(
      destinosNoAr({ ...base, event: {} as Event, news: { publicado: true } as News }).site,
    ).toBe(true);
  });
  it('entre várias, vale a que está no ar', () => {
    const item = (id: string, publicado: boolean, n: number) => ({
      id,
      publicado,
      deletedAt: null,
      updatedAt: dia(n),
    });
    expect(principal([item('novo', false, 9), item('no-ar', true, 1)])?.id).toBe('no-ar');
    expect(principal([item('a', false, 1), item('b', false, 2)])?.id).toBe('b');
  });
});

describe('porta', () => {
  it('rascunhos vêm antes dos publicados, e o mais perto de hoje primeiro', () => {
    const lista = ordenarParaContinuar(
      [
        { id: 'p', rascunho: false, dataInicio: dia(10) },
        { id: 'longe', rascunho: true, dataInicio: dia(1) },
        { id: 'perto', rascunho: true, dataInicio: dia(9) },
      ],
      dia(10),
    );
    expect(lista.map((item) => item.id)).toEqual(['perto', 'longe', 'p']);
  });
  it('diz o próximo passo', () => {
    const event = { dataInicio: dia(1), tipo: 'evento', rascunho: true } as Event;
    expect(oQueFalta(event, dia(2), { relato: false, fotos: false })).toBe(
      'Falta contar como foi e enviar fotos',
    );
    expect(oQueFalta(event, dia(2), { relato: true, fotos: true })).toBe(
      'Falta escolher onde sai e publicar',
    );
  });
  it('conta os arquivos em português', () => {
    expect(contarArquivos(['foto', 'foto', 'video', 'documento'])).toBe(
      '2 fotos, 1 vídeo e 1 documento',
    );
    expect(contarArquivos([])).toBe('');
  });
});

describe('unir arquivos repetidos', () => {
  const item = (id: string, eventId: string, extra: Partial<ArchiveItem> = {}) =>
    ({
      id,
      eventId,
      tipo: 'foto',
      publicacaoStatus: 'rascunho',
      createdAt: dia(1),
      deletedAt: null,
      ...extra,
    }) as ArchiveItem;
  it('só junta rascunhos do mesmo tipo e dia, e mantém o do acontecimento aberto', () => {
    const grupos = gruposRepetidos(
      [
        item('outro', 'e2'),
        item('meu', 'e1', { createdAt: dia(5) }),
        item('publicado', 'e1', { publicacaoStatus: 'publicado' }),
        item('outro-dia', 'e3'),
        item('documento', 'e1', { tipo: 'documento' }),
      ],
      (i) => (i.eventId === 'e3' ? dia(20) : dia(3)),
      { id: 'e1', data: dia(3) },
    );
    expect(grupos).toHaveLength(1);
    expect(grupos[0]!.principal.id).toBe('meu');
    expect(grupos[0]!.repetidos.map((i) => i.id)).toEqual(['outro']);
  });
});
