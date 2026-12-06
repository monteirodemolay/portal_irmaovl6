// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell, type AppShellNavSection } from './app-shell';

const state = vi.hoisted(() => ({ pathname: '/admin/conteudo/avisos' }));
vi.mock('next/navigation', () => ({
  usePathname: () => state.pathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLDivElement;
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
});

const sections: AppShellNavSection[] = [
  {
    items: [
      { href: '/admin', content: 'Início' },
      {
        href: '/admin/publicacoes',
        content: 'Publicar',
        activePaths: ['/admin/conteudo/avisos', '/admin/comunicacao'],
        children: [
          { href: '/admin/publicacoes', label: 'Publicações', exact: true },
          { href: '/admin/conteudo/avisos', label: 'Avisos' },
          { href: '/admin/comunicacao/modelos', label: 'Modelos', secondary: true },
        ],
      },
      {
        href: '/admin/pessoas',
        content: 'Irmãos',
        children: [{ href: '/admin/pessoas/irmaos', label: 'Lista de Irmãos' }],
      },
    ],
  },
];

function render(pathname: string) {
  state.pathname = pathname;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root!.render(
      createElement(AppShell, {
        brand: 'VL6',
        sections,
        topbarLeft: null,
        topbarRight: null,
        children: 'conteúdo',
      }),
    ),
  );
}
/** Só o que o usuário enxerga: links dentro de um "Mais" recolhido não contam. */
const labels = () =>
  Array.from(host.querySelectorAll('aside nav a'))
    .filter((a) => {
      const group = a.closest('details');
      return !group || group.open;
    })
    .map((a) => a.textContent?.trim());

describe('menu lateral com telas da área', () => {
  it('abre só a área atual e marca a tela em que o usuário está', () => {
    render('/admin/conteudo/avisos/novo');
    expect(labels()).toEqual(['Início', 'Publicar', 'Publicações', 'Avisos', 'Irmãos']);
    const current = host.querySelector('aside nav a[aria-current="page"]');
    expect(current?.textContent).toBe('Avisos');
  });

  it('guarda telas secundárias em "Mais" e abre o grupo quando uma delas está ativa', () => {
    render('/admin/comunicacao/modelos');
    const details = host.querySelector('aside details') as HTMLDetailsElement;
    expect(details.open).toBe(true);
    expect(details.textContent).toContain('Mais (1)');
  });

  it('não abre submenu em área que não é a atual', () => {
    render('/admin');
    expect(labels()).toEqual(['Início', 'Publicar', 'Irmãos']);
  });

  it('não desenha barra de abas na página', () => {
    render('/admin/pessoas/irmaos');
    expect(host.querySelectorAll('main [role="tablist"]').length).toBe(0);
    expect(labels()).toEqual(['Início', 'Publicar', 'Irmãos', 'Lista de Irmãos']);
  });
});
