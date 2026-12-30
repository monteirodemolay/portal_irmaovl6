import { describe, expect, it } from 'vitest';
import {
  deMesAno,
  ordenarFormacoes,
  paraMesAno,
  periodoPorExtenso,
} from './periodo-do-curriculo';

describe('datas do currículo', () => {
  it('abrir e salvar não muda o mês, em qualquer fuso', () => {
    const guardada = new Date(deMesAno('2010-03').data!);
    expect(paraMesAno(guardada)).toBe('2010-03');
  });

  it('só o ano continua só o ano', () => {
    const { data, semMes } = deMesAno('1998');
    expect(semMes).toBe(true);
    expect(paraMesAno(new Date(data!), semMes)).toBe('1998');
  });

  it('escreve o período', () => {
    expect(periodoPorExtenso('2010-03', '2014-12', false)).toBe('mar de 2010 a dez de 2014');
    expect(periodoPorExtenso('2025', '', true)).toBe('desde 2025, em curso');
    expect(periodoPorExtenso('', '1998', false)).toBe('concluído em 1998');
    expect(periodoPorExtenso('', '', false)).toBeNull();
  });

  it('ordena em curso primeiro e depois a mais recente', () => {
    const f = (id: string, fim: string | null, atual = false) => ({
      id,
      atual,
      dataInicio: null,
      dataFim: fim ? new Date(fim) : null,
    });
    const lista = [f('sem data', null), f('antiga', '1998'), f('cursando', null, true), f('nova', '2020')];
    expect(ordenarFormacoes(lista).map((x) => x.id)).toEqual([
      'cursando',
      'nova',
      'antiga',
      'sem data',
    ]);
  });
});
