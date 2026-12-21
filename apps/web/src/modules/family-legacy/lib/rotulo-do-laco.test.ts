import { describe, expect, it } from 'vitest';
import { rotuloDoOutroNoLaco } from './rotulo-do-laco';

const base = {
  fromKind: 'member',
  toKind: 'member',
  parentRole: null,
  childRole: null,
  declaredLabel: null,
};

describe('rotuloDoOutroNoLaco', () => {
  it('pai e filho vistos de cada lado', () => {
    const laco = { ...base, fromId: 'antonio', toId: 'joao', relationKind: 'parent_of', parentRole: 'pai' };
    expect(rotuloDoOutroNoLaco(laco, 'joao')).toBe('pai');
    expect(rotuloDoOutroNoLaco(laco, 'antonio')).toBe('filho');
  });
  it('padrinho e afilhado', () => {
    const laco = { ...base, fromId: 'sebastiao', toId: 'joao', relationKind: 'sponsor_of' };
    expect(rotuloDoOutroNoLaco(laco, 'joao')).toBe('padrinho maçônico');
    expect(rotuloDoOutroNoLaco(laco, 'sebastiao')).toBe('afilhado maçônico');
  });
  it('irmão entre Irmãos', () => {
    const laco = { ...base, fromId: 'joao', toId: 'carlos', relationKind: 'sibling_of' };
    expect(rotuloDoOutroNoLaco(laco, 'joao')).toBe('irmão');
  });
});
