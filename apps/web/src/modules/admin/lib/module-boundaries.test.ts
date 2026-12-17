import { describe, expect, it } from 'vitest';
import { SEPARATE_MODULES } from './module-boundaries';

describe('módulos apartados futuros', () => {
  it('não cria módulo futuro nem acopla o núcleo nesta etapa', () => {
    expect(SEPARATE_MODULES).toEqual([]);
  });
});
