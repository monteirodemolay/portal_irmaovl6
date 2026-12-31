import { describe, expect, it } from 'vitest';
import { dentroDoPeriodo } from './board-term-period';

const gestao = { periodoInicio: new Date('2026-01-01'), periodoFim: new Date('2026-12-31') };

describe('dentroDoPeriodo', () => {
  it('conta o último dia inteiro no horário de Brasília', () => {
    expect(dentroDoPeriodo(gestao, '2026-12-31T00:16:47Z')).toBe(true);
    expect(dentroDoPeriodo(gestao, '2026-12-31T23:59:59-03:00')).toBe(true);
  });

  it('termina na virada do dia seguinte', () => {
    expect(dentroDoPeriodo(gestao, '2027-01-01T00:00:00-03:00')).toBe(false);
  });

  it('não começa antes do início', () => {
    expect(dentroDoPeriodo(gestao, '2025-12-31T12:00:00Z')).toBe(false);
  });

  it('aceita datas em texto, como nas telas públicas', () => {
    expect(
      dentroDoPeriodo(
        { periodoInicio: '2026-01-01T00:00:00.000Z', periodoFim: '2026-12-31T00:00:00.000Z' },
        '2026-12-31T15:00:00Z',
      ),
    ).toBe(true);
  });
});
