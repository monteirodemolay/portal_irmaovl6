import { describe, expect, it } from 'vitest';
import { RESOURCE_KEYS } from '@vl6/shared';
import { rotuloDaPermissao, rotuloDoPapel } from './rotulos-permissao';

describe('rotuloDaPermissao', () => {
  it('tem nome em português para todos os recursos', () => {
    const semNome = RESOURCE_KEYS.filter((r) =>
      rotuloDaPermissao(`${r}:manage`).startsWith(`${r}:`),
    );
    expect(semNome).toEqual([]);
  });
  it('traduz a ação e preserva o que não conhece', () => {
    expect(rotuloDaPermissao('libraryItem:read')).toBe('Biblioteca: ver');
    expect(rotuloDaPermissao('novo:exportar')).toBe('novo: exportar');
    expect(rotuloDoPapel('membro')).toBe('Irmão');
    expect(rotuloDoPapel('Chanceler')).toBe('Chanceler');
  });
});
