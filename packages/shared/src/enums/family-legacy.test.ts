import { describe, expect, it } from 'vitest';
import { genderizeKinshipLabel } from './family-legacy';

describe('genderizeKinshipLabel', () => {
  it('escolhe o lado do par pelo sexo', () => {
    expect(genderizeKinshipLabel('Avô ou avó paterno(a)', 'masculino')).toBe('Avô paterno');
    expect(genderizeKinshipLabel('Avô ou avó paterno(a)', 'feminino')).toBe('Avó paterna');
    expect(genderizeKinshipLabel('Pai ou mãe', 'feminino')).toBe('Mãe');
    expect(genderizeKinshipLabel('Genro ou nora', 'feminino')).toBe('Nora');
    expect(genderizeKinshipLabel('Enteado(a) de', 'feminino')).toBe('Enteada de');
  });
  it('sem sexo, deixa o rótulo como veio', () => {
    expect(genderizeKinshipLabel('Tio ou tia', null)).toBe('Tio ou tia');
    expect(genderizeKinshipLabel('Cônjuge', 'feminino')).toBe('Cônjuge');
  });
});
