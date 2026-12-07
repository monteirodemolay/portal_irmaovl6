import { describe, expect, it } from 'vitest';
import {
  PARAMASONIC_KINSHIPS_BY_KIND,
  ageFromBirthYear,
  suggestNucleus,
} from './paramasonic-nuclei';

describe('suggestNucleus', () => {
  it('sugere Escudeiros aos 9 anos no DeMolay', () => {
    expect(suggestNucleus('demolay', 9)?.key).toBe('escudeiros');
  });

  it('sugere DeMolay aos 15 e Sênior aos 25', () => {
    expect(suggestNucleus('demolay', 15)?.key).toBe('demolay');
    expect(suggestNucleus('demolay', 25)?.key).toBe('senior');
  });

  it('sugere Abelhinhas aos 8 e Filhas de Jó aos 20 (prefere o núcleo jovem)', () => {
    expect(suggestNucleus('jobs_daughters', 8)?.key).toBe('abelhinhas');
    expect(suggestNucleus('jobs_daughters', 20)?.key).toBe('filhas-de-jo');
    expect(suggestNucleus('jobs_daughters', 30)?.key).toBe('conselho-guardiao');
  });

  it('não sugere núcleo etário para entidade sem faixa jovem', () => {
    expect(suggestNucleus('female_fraternity', 40)).toBeNull();
    expect(suggestNucleus('lowton', 10)).toBeNull();
  });

  it('abaixo da idade mínima não sugere', () => {
    expect(suggestNucleus('demolay', 5)).toBeNull();
  });
});

describe('parentescos aceitos', () => {
  it('Fraternidade Feminina aceita apenas esposa e mãe', () => {
    expect(PARAMASONIC_KINSHIPS_BY_KIND.female_fraternity).toEqual(['esposa', 'mae']);
  });
});

describe('ageFromBirthYear', () => {
  it('calcula pela diferença de anos', () => {
    expect(ageFromBirthYear(2014, new Date('2026-12-06T00:00:00Z'))).toBe(12);
  });
});
