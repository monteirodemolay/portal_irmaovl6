import { describe, expect, it } from 'vitest';
import { municipiosDaUf } from './municipios';
import { UFS } from './ufs';

describe('municipiosDaUf', () => {
  it('traz as 27 UFs com cidades', () => {
    expect(UFS).toHaveLength(27);
    for (const u of UFS) expect(municipiosDaUf(u.sigla).length).toBeGreaterThan(0);
  });

  it('acha Rio Verde em GO e aceita sigla minúscula', () => {
    expect(municipiosDaUf('go')).toContain('Rio Verde');
  });

  it('devolve vazio para UF inválida', () => {
    expect(municipiosDaUf('XX')).toEqual([]);
  });
});
