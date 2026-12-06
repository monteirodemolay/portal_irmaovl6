// @vitest-environment jsdom
import React, { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DashboardOverviewData } from '../lib/dashboard-overview-model';
import { OPEN_ADMIN_SEARCH_EVENT } from '../lib/admin-search';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('next/link', () => ({
  default: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) =>
    createElement('a', props, children),
}));
vi.mock('@vl6/ui', () => {
  const Icon = () => null;
  return {
    Archive: Icon,
    ArrowUpRight: Icon,
    CalendarDays: Icon,
    GraduationCap: Icon,
    LayoutDashboard: Icon,
    Library: Icon,
    Search: Icon,
    Settings: Icon,
    ShieldCheck: Icon,
    Upload: Icon,
    Users: Icon,
  };
});
vi.mock('./admin-tool-directory', () => ({ AdminToolDirectory: () => null }));
vi.mock('./portal-surfaces-panel', () => ({ PortalSurfacesPanel: () => null }));
import { AdminControlCenter } from './admin-control-center';

Object.assign(globalThis, { React, IS_REACT_ACT_ENVIRONMENT: true });
let root: Root | undefined, host: HTMLDivElement;
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  host?.remove();
  root = undefined;
});

const tool = (href: string) => ({ href, label: href, group: 'g' });
const base: DashboardOverviewData = {
  tenantName: 'Loja A',
  from: '2026-10-01',
  to: '2026-10-07',
  updatedAt: '2026-10-07T12:00:00Z',
  priority: [],
  modules: [],
  tasks: [
    {
      kind: 'Pendência',
      count: 3,
      label: 'Revisar contribuições',
      detail: 'Registros pendentes',
      href: '/admin/acervo/contribuicoes',
    },
  ],
  situations: [],
  coverage: null,
  agenda: [],
  audit: { items: [], complete: true, state: 'forbidden', counts: [] },
  failures: [],
  tools: [
    tool('/admin/publicacoes'),
    tool('/admin/publicacoes/novo'),
    tool('/admin/pessoas/irmaos'),
  ],
};

async function render(props: { data?: DashboardOverviewData; canUpload?: boolean } = {}) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () =>
    root!.render(createElement(AdminControlCenter, { data: props.data ?? base, ...props })),
  );
}

const hrefs = () =>
  Array.from(host.querySelectorAll('section[aria-labelledby="acoes-principais"] a')).map((a) =>
    a.getAttribute('href'),
  );

describe('Central de Controle simplificada', () => {
  it('mostra as quatro tarefas frequentes quando o perfil pode usar todas', async () => {
    await render({ canUpload: true });
    expect(hrefs()).toEqual([
      '/admin/publicacoes/novo',
      '/admin/publicacoes',
      '/admin/pessoas/irmaos',
      '/admin/enviar',
    ]);
  });

  it('omite a tarefa que o perfil não pode usar', async () => {
    await render({ data: { ...base, tools: [tool('/admin/publicacoes')] }, canUpload: false });
    expect(hrefs()).toEqual(['/admin/publicacoes']);
  });

  it('a barra de busca pede a abertura da busca global', async () => {
    await render();
    const listener = vi.fn();
    window.addEventListener(OPEN_ADMIN_SEARCH_EVENT, listener);
    const button = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Buscar'),
    ) as HTMLButtonElement;
    await act(async () => button.click());
    window.removeEventListener(OPEN_ADMIN_SEARCH_EVENT, listener);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('mantém pendências à vista e o restante recolhido, sem perder conteúdo', async () => {
    await render();
    expect(host.querySelector('#fila-operacional')?.textContent).toContain('Revisar contribuições');
    const blocks = Array.from(host.querySelectorAll('details'));
    expect(blocks.map((d) => d.id)).toEqual(['panorama', 'atividade', 'ferramentas']);
    expect(blocks.every((d) => !d.open)).toBe(true);
    expect(host.querySelector('#panorama')?.textContent).toContain('Panorama do Portal');
    expect(host.querySelector('#atividade')?.textContent).toContain('Relatórios administrativos');
  });
});
