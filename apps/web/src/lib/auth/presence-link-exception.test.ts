import { describe, expect, it } from 'vitest';
import { isPresenceLinkPath } from './presence-link-exception';

describe('isPresenceLinkPath', () => {
  it('aceita só a página do link de um evento', () => {
    expect(isPresenceLinkPath('/presenca/abc123')).toBe(true);
    expect(isPresenceLinkPath('/presenca/abc123/')).toBe(true);
  });

  it('não abre nenhuma outra área travada', () => {
    expect(isPresenceLinkPath('/presenca')).toBe(false);
    expect(isPresenceLinkPath('/presenca/abc/outra')).toBe(false);
    expect(isPresenceLinkPath('/agenda')).toBe(false);
    expect(isPresenceLinkPath('/eventos/abc')).toBe(false);
    expect(isPresenceLinkPath('/admin/presenca/abc')).toBe(false);
    expect(isPresenceLinkPath('')).toBe(false);
    expect(isPresenceLinkPath(null)).toBe(false);
  });
});
