import { describe, expect, it } from 'vitest';
import { cerimoniasForaDaLoja, origemMaconica } from './loja-de-origem';

const d = (v: string) => new Date(`${v}T00:00:00Z`);
const base = { dataElevacao: d('2015-05-01'), dataExaltacao: d('2018-05-01') };

describe('Loja de origem', () => {
  it('quem iniciou na nossa Loja não tem origem nem cerimônia de fora', () => {
    expect(origemMaconica(base)).toBeNull();
    expect(origemMaconica({ ...base, lojaIniciacao: '  ' })).toBeNull();
    expect(cerimoniasForaDaLoja(base).iniciacao).toBe(false);
  });
  it.each([
    ['aprendiz', false, false],
    ['companheiro', true, false],
    ['mestre', true, true],
  ] as const)('chegou como %s', (grauIngresso, elevacao, exaltacao) => {
    expect(cerimoniasForaDaLoja({ ...base, lojaIniciacao: 'Loja Exemplo', grauIngresso })).toEqual({
      iniciacao: true,
      elevacao,
      exaltacao,
    });
  });
  it('sem o grau de chegada, vale a data de ingresso', () => {
    const m = { ...base, lojaIniciacao: 'Loja Exemplo', dataIngressoLoja: d('2016-01-01') };
    expect(cerimoniasForaDaLoja(m)).toEqual({ iniciacao: true, elevacao: true, exaltacao: false });
  });
});
