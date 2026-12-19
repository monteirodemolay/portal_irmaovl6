import { describe, expect, it } from 'vitest';
import { formatarDataCivil } from './etapa2-ui';

describe('formatarDataCivil', () => {
  it('meia-noite UTC de cadastro antigo mostra o próprio dia, não o anterior', () => {
    expect(formatarDataCivil(new Date('1987-03-08T00:00:00Z'))).toBe('8 de março de 1987');
  });
  it('data salva ao meio-dia também mostra o mesmo dia', () => {
    expect(formatarDataCivil(new Date('1987-03-08T12:00:00Z'))).toBe('8 de março de 1987');
  });
  it('vazio ou inválido não aparece', () => {
    expect(formatarDataCivil(null)).toBeNull();
    expect(formatarDataCivil(new Date('x'))).toBeNull();
  });
});
