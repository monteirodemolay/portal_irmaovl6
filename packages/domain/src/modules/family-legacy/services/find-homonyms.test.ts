import { describe, expect, it } from 'vitest';
import { nascimentosIncompativeis, nomesParecidos } from './find-homonyms';

describe('nomesParecidos', () => {
  it('ignora acento, caixa e partículas', () => {
    expect(nomesParecidos('José da Silva Prado', 'JOSE SILVA PRADO')).toBe(true);
  });
  it('aceita o nome abreviado, com nome e sobrenome', () => {
    expect(nomesParecidos('Ana Prado', 'Ana Souza Prado')).toBe(true);
  });
  it('não compara só o primeiro nome', () => {
    expect(nomesParecidos('Ana', 'Ana Souza Prado')).toBe(false);
  });
  it('separa pai e filho com o mesmo nome', () => {
    expect(nomesParecidos('José Silva Prado', 'José Silva Prado Filho')).toBe(false);
  });
  it('separa sobrenomes diferentes', () => {
    expect(nomesParecidos('José Silva Prado', 'José Silva Moura')).toBe(false);
  });
});

describe('nascimentosIncompativeis', () => {
  it('só descarta quando as duas datas existem e diferem', () => {
    const a = new Date('1950-02-01T12:00:00Z');
    expect(nascimentosIncompativeis(a, null)).toBe(false);
    expect(nascimentosIncompativeis(a, new Date('1950-02-01T00:00:00Z'))).toBe(false);
    expect(nascimentosIncompativeis(a, new Date('1971-02-01T00:00:00Z'))).toBe(true);
  });
});
