import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = fileURLToPath(new URL('../../../', import.meta.url));
const ler = (arquivo: string) => readFileSync(join(SRC, arquivo), 'utf8');

/** Menu único em todas as telas (Luís, 28/12/2026; documento 40). */
describe('menu único', () => {
  it('toda casca usa o topo do Site', () => {
    for (const casca of [
      'modules/public-home/components/public-shell.tsx',
      'modules/public-home/components/casca-avulsa.tsx',
      'app/admin/novo/layout.tsx',
      'app/admin/novo/casca-nova.tsx',
      'app/admin/novo/casca-gestao.tsx',
    ])
      expect(ler(casca), casca).toContain('<SiteHeader />');
  });

  it('as telas sem casca própria entram na casca avulsa', () => {
    for (const arquivo of [
      'app/(auth)/layout.tsx',
      'app/termos/layout.tsx',
      'app/portal-em-aprimoramento/layout.tsx',
      'app/plataforma/layout.tsx',
      'app/not-found.tsx',
    ])
      expect(ler(arquivo), arquivo).toContain('<CascaAvulsa>');
  });

  it('os menus antigos não voltam', () => {
    for (const arquivo of [
      'app/admin/novo/menu-gestao.tsx',
      'app/admin/novo/teste-irmao/menu-irmao.tsx',
      'app/admin/novo/teste-irmao/site-logado/menu-site-logado.tsx',
    ])
      expect(existsSync(join(SRC, arquivo)), arquivo).toBe(false);
  });

  it('a barra lateral antiga só resta no projetor da Cripta', () => {
    const usos = (readdirSync(join(SRC, 'app'), { recursive: true }) as string[]).filter(
      (arquivo) => arquivo.endsWith('.tsx') && ler(join('app', arquivo)).includes('<AppShell'),
    );
    expect(usos).toEqual([join('(member)', 'layout.tsx')]);
  });
});
