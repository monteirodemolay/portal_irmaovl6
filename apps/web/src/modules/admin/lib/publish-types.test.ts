import { describe, expect, it } from 'vitest';
import { ADMIN_CHILD_ROUTES, ADMIN_TOOLS } from './admin-tool-directory';
import { PUBLISH_TYPES, visiblePublishTypes } from './publish-types';

describe('catálogo de Nova publicação', () => {
  it('cada tipo aponta para uma tela registrada no painel', () => {
    const hrefs = new Set([
      ...ADMIN_TOOLS.map((tool) => tool.href),
      ...ADMIN_CHILD_ROUTES.map((route) => route.href),
      // Palavra do Venerável: tela própria do Venerável, fora de /admin.
      '/palavra-do-veneravel/publicar',
    ]);
    for (const type of PUBLISH_TYPES) expect(hrefs.has(type.href), type.href).toBe(true);
  });

  it('não repete tipo nem destino', () => {
    expect(new Set(PUBLISH_TYPES.map((t) => t.key)).size).toBe(PUBLISH_TYPES.length);
    expect(new Set(PUBLISH_TYPES.map((t) => t.href)).size).toBe(PUBLISH_TYPES.length);
  });

  it('explica onde aparece e como publica em todos os tipos', () => {
    for (const type of PUBLISH_TYPES) {
      expect(type.appearsIn.length, type.key).toBeGreaterThan(5);
      expect(type.howPublishes.length, type.key).toBeGreaterThan(5);
    }
  });

  it('mostra só os tipos que o perfil pode criar', () => {
    const only = visiblePublishTypes((permission) => permission === 'news:create');
    expect(only.map((t) => t.key)).toEqual(['noticia', 'palavra-do-veneravel']);
    expect(visiblePublishTypes(() => false)).toEqual([]);
  });
});
