import { describe, expect, it } from 'vitest';
import { ADMIN_CHILD_ROUTES, ADMIN_TOOLS, adminAreaHref } from './admin-tool-directory';
import { PUBLISH_TYPES, visiblePublishTypes } from './publish-types';

describe('catálogo de Nova publicação', () => {
  it('cada tipo aponta para uma tela registrada no painel', () => {
    const hrefs = new Set([
      ...ADMIN_TOOLS.map((tool) => tool.href),
      ...ADMIN_CHILD_ROUTES.map((route) => route.href),
      // A porta única é a própria página da área Publicar.
      adminAreaHref('publicar'),
      // Palavra do Venerável: tela própria do Venerável, fora de /admin.
      '/palavra-do-veneravel/publicar',
    ]);
    for (const type of PUBLISH_TYPES) expect(hrefs.has(type.href), type.href).toBe(true);
  });

  it('não repete tipo, e só o acontecimento divide a mesma porta', () => {
    expect(new Set(PUBLISH_TYPES.map((t) => t.key)).size).toBe(PUBLISH_TYPES.length);
    const proprios = PUBLISH_TYPES.filter((t) => !t.acontecimento).map((t) => t.href);
    expect(new Set(proprios).size).toBe(proprios.length);
    expect(proprios).not.toContain(adminAreaHref('publicar'));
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
