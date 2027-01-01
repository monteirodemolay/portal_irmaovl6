import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  ADMIN_AREAS,
  ADMIN_CHILD_ROUTES,
  ADMIN_HUB_ROUTES,
  ADMIN_REDIRECT_ROUTES,
  ADMIN_TOOLS,
  ADMIN_AREA_ORDER,
  AREA_ANTIGA,
} from './admin-tool-directory';

const APP_DIR = fileURLToPath(new URL('../../../app', import.meta.url));
const ADMIN_DIR = join(APP_DIR, 'admin');

function listPages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return listPages(path);
    return name === 'page.tsx' ? [path] : [];
  });
}

function routeOf(pagePath: string): string {
  const rel = relative(APP_DIR, pagePath).split(sep).slice(0, -1).join('/');
  return `/${rel}`;
}

function pageFile(route: string): string {
  return join(APP_DIR, ...route.split('/').filter(Boolean), 'page.tsx');
}

/** Rotas sem segmentos dinâmicos (`[id]`), paralelos (`@drawer`) ou de grupo. */
// As telas novas do Portal do Irmão e da Gestão VL6 em `/admin/novo/*`
// têm o menu único do Site (site-topo.tsx), não a Central
// de Administração; ficam fora desta conferência até a virada de rotas.
const staticRoutes = listPages(ADMIN_DIR)
  .map(routeOf)
  .filter((route) => !/[[@(]/.test(route))
  .filter((route) => !route.startsWith('/admin/novo/'));

const registered = new Set(ADMIN_TOOLS.map((tool) => tool.href));
const children = new Map(ADMIN_CHILD_ROUTES.map((child) => [child.href, child.parent]));

describe('Central de Administração: nenhuma tela sem entrada', () => {
  it('toda tela estática de /admin tem um ponto de entrada conhecido', () => {
    const orphans = staticRoutes.filter(
      (route) =>
        !registered.has(route) &&
        !children.has(route) &&
        !ADMIN_REDIRECT_ROUTES.includes(route) &&
        !ADMIN_HUB_ROUTES.includes(route),
    );
    expect(orphans).toEqual([]);
  });

  it('toda ferramenta registrada aponta para uma tela que existe', () => {
    const catchAllKnowledge = existsSync(
      join(ADMIN_DIR, 'conhecimento', '[[...path]]', 'page.tsx'),
    );
    const missing = ADMIN_TOOLS.map((tool) => tool.href).filter(
      (href) =>
        !existsSync(pageFile(href)) &&
        !(catchAllKnowledge && href.startsWith('/admin/conhecimento')),
    );
    expect(missing).toEqual([]);
  });

  it('não registra a mesma tela duas vezes', () => {
    const hrefs = ADMIN_TOOLS.map((tool) => tool.href);
    expect(hrefs.length).toBe(new Set(hrefs).size);
  });

  it('cada tela de criação é aberta a partir da sua tela-mãe', () => {
    for (const { href, parent } of ADMIN_CHILD_ROUTES) {
      expect(existsSync(pageFile(href)), href).toBe(true);
      const parentSource = readFileSync(pageFile(parent), 'utf8');
      const lastSegment = href.split('/').pop()!;
      expect(parentSource.includes(href) || parentSource.includes(`/${lastSegment}`), href).toBe(
        true,
      );
    }
  });

  it('endereços antigos e raízes de área continuam redirecionando', () => {
    for (const route of ADMIN_REDIRECT_ROUTES) {
      const source = readFileSync(pageFile(route), 'utf8');
      expect(/redirect/i.test(source), route).toBe(true);
    }
  });

  it('ferramentas avançadas sempre têm seção; ferramentas de rotina pertencem a uma área existente', () => {
    for (const tool of ADMIN_TOOLS) {
      expect(ADMIN_AREAS[tool.area], tool.href).toBeDefined();
      if (tool.tier === 'avancado') expect(tool.section, tool.href).toBeDefined();
    }
  });

  it('cada área da Gestão VL6 tem ao menos uma tela principal', () => {
    for (const area of ADMIN_AREA_ORDER) {
      expect(
        ADMIN_TOOLS.some((tool) => tool.area === area && tool.destaque),
        area,
      ).toBe(true);
    }
  });

  it('os endereços das áreas antigas levam a um módulo de hoje', () => {
    for (const [antiga, nova] of Object.entries(AREA_ANTIGA)) {
      expect(ADMIN_AREA_ORDER, antiga).toContain(nova);
      expect(ADMIN_AREA_ORDER as string[], antiga).not.toContain(antiga);
    }
    for (const antiga of ['acervo', 'auditoria', 'acessos', 'sistema'])
      expect(AREA_ANTIGA[antiga], antiga).toBeDefined();
  });

  it('as telas de importação já utilizadas não voltam ao menu', () => {
    const hrefs = [...registered];
    expect(hrefs.some((href) => /importar/.test(href))).toBe(false);
    expect(staticRoutes.some((route) => /importar/.test(route))).toBe(false);
  });
});

describe('Gestão VL6 enxuta', () => {
  it('cada área tem no máximo 5 telas principais e nenhuma tela avançada é principal', () => {
    const counts = new Map<string, number>();
    for (const tool of ADMIN_TOOLS) {
      if (tool.tier === 'avancado') expect(tool.destaque, tool.href).toBeFalsy();
      if (tool.destaque) counts.set(tool.area, (counts.get(tool.area) ?? 0) + 1);
    }
    for (const [area, total] of counts) expect(total, area).toBeLessThanOrEqual(5);
  });

  it('a Gestão VL6 não tem mais casca com abas nem menu lateral da antiga Central', () => {
    const removidos = [
      'components/layout/admin-area-workspace.tsx',
      'components/layout/admin-workspace-shell.tsx',
      'components/layout/admin-navigation.tsx',
      'modules/admin/components/admin-control-center.tsx',
      'modules/admin/components/new-backend-home.tsx',
    ];
    const SRC_DIR = fileURLToPath(new URL('../../../', import.meta.url));
    for (const arquivo of removidos)
      expect(existsSync(join(SRC_DIR, arquivo)), arquivo).toBe(false);
    const layouts = listPages(ADMIN_DIR).map((page) => page.replace(/page\.tsx$/, 'layout.tsx'));
    for (const layout of layouts) {
      if (!existsSync(layout)) continue;
      expect(readFileSync(layout, 'utf8').includes('AdminAreaWorkspace'), layout).toBe(false);
    }
  });
});

describe('junção das telas repetidas (01/01/2027)', () => {
  const CONFIG = readFileSync(
    fileURLToPath(new URL('../../../../next.config.ts', import.meta.url)),
    'utf8',
  );

  it('cada endereço antigo saiu do código e leva à tela que ficou', () => {
    for (const antigo of [
      '/admin/conteudo/aviso-topo',
      '/admin/conteudo/notificacoes/nova',
      '/admin/acervo/lixeira',
      '/admin/acervo/biblioteca/lixeira',
      '/admin/cripta/manutencao',
      '/admin/cripta/demonstracao',
      '/admin/cripta/laboratorio',
      '/admin/pessoas/central',
    ]) {
      expect(existsSync(pageFile(antigo)), antigo).toBe(false);
      expect(registered.has(antigo), antigo).toBe(false);
      expect(CONFIG.includes(`['${antigo}', '`), antigo).toBe(true);
    }
  });
});
