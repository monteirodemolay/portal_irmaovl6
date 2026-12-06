import { describe, expect, it } from 'vitest';
import type { AuthContext, Role } from '@vl6/domain';
import type { PermissionKey } from '@vl6/shared';
import { ADMIN_TOOLS } from '@/modules/admin/lib/admin-tool-directory';
import { buildAdminNavSections } from './admin-navigation';

const permissions = [
  ...new Set(ADMIN_TOOLS.flatMap((tool) => tool.permissions)),
] as PermissionKey[];
const ctx: AuthContext = { uid: 'u', tenantId: 't', roleId: 'r', permissions };
const role = { chave: 'admin', sistemico: true, permissoes: permissions } as unknown as Role;

const sections = buildAdminNavSections(ctx, role);
const items = sections.flatMap((section) => section.items);

describe('facilidade do menu do painel (administrador com todas as permissões)', () => {
  it('tem poucas entradas de primeiro nível', () => {
    expect(items.length).toBeLessThanOrEqual(8);
  });

  it('nenhuma tela aparece duas vezes no menu', () => {
    const hrefs = items.flatMap((item) => item.children?.map((child) => child.href) ?? []);
    expect(hrefs.filter((href, i) => hrefs.indexOf(href) !== i)).toEqual([]);
  });

  it('toda tela de rotina chega em até dois toques: área e tela', () => {
    const reachable = new Set(items.flatMap((item) => item.children?.map((c) => c.href) ?? []));
    const missing = ADMIN_TOOLS.filter(
      (tool) => tool.tier === 'rotina' && !tool.entry && !reachable.has(tool.href),
    ).map((tool) => tool.href);
    expect(missing).toEqual([]);
  });

  it('cada área mostra no máximo 5 telas em destaque; o resto fica em "Mais"', () => {
    for (const item of items) {
      const primary = item.children?.filter((child) => !child.secondary) ?? [];
      expect(primary.length, item.href).toBeLessThanOrEqual(5);
    }
  });
});
