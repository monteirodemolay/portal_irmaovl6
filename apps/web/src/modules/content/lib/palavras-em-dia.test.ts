import { describe, expect, it, vi } from 'vitest';
import { comPalavrasEmDia } from './palavras-em-dia';

const AGORA = new Date('2026-12-20T15:00:00Z').getTime();

describe('comPalavrasEmDia', () => {
  it('sem Palavra agendada usa a entrada de sempre', async () => {
    const ler = vi.fn(async () => ({ proximaAgendada: null, itens: 1 }));
    await comPalavrasEmDia(ler, AGORA);
    expect(ler.mock.calls).toEqual([['base']]);
  });

  it('Palavra agendada para depois continua na entrada de sempre', async () => {
    const ler = vi.fn(async () => ({ proximaAgendada: '2026-12-21T11:00:00.000Z' }));
    await comPalavrasEmDia(ler, AGORA);
    expect(ler.mock.calls).toEqual([['base']]);
  });

  it('hora vencida lê de novo com a hora como marca', async () => {
    const ler = vi.fn(async (marca: string) =>
      marca === 'base'
        ? { proximaAgendada: '2026-12-20T14:00:00.000Z', itens: 1 }
        : { proximaAgendada: '2026-12-27T14:00:00.000Z', itens: 2 },
    );
    const lote = await comPalavrasEmDia(ler, AGORA);
    expect(ler.mock.calls).toEqual([['base'], ['2026-12-20T14:00:00.000Z']]);
    expect(lote.itens).toBe(2);
  });

  it('nunca passa de 3 voltas', async () => {
    const ler = vi.fn(async () => ({ proximaAgendada: '2026-12-20T14:00:00.000Z' }));
    await comPalavrasEmDia(ler, AGORA);
    expect(ler).toHaveBeenCalledTimes(4);
  });
});
