import { describe, expect, it } from 'vitest';
import { sugerirSexo } from './sugerir-sexo';

describe('sugerirSexo', () => {
  it('reconhece nomes comuns', () => {
    expect(sugerirSexo('Kamilly Victoria Lopes Silva')).toBe('F');
    expect(sugerirSexo('Bernardo Lopes Silva')).toBe('M');
    expect(sugerirSexo('Raquel Souza')).toBe('F');
    expect(sugerirSexo('Luca Moreira')).toBe('M');
    expect(sugerirSexo('Esther Bueno Ferreira')).toBe('F');
    expect(sugerirSexo('Athos Bueno Ferreira')).toBe('M');
    expect(sugerirSexo('Irumuara Interaminense Uliana Filho')).toBe('M');
  });
  it('devolve dúvida para nomes dos dois sexos ou vazios', () => {
    expect(sugerirSexo('Ariel Santos')).toBeNull();
    expect(sugerirSexo('')).toBeNull();
  });
});
