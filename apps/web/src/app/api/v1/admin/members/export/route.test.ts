import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const fixture = vi.hoisted(() => ({
  session: null as unknown,
  search: vi.fn(),
  append: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/with-api-logging', () => ({
  withApiLogging: (_nome: string, handler: unknown) => handler,
}));
vi.mock('@/lib/auth/get-current-session', () => ({
  getCurrentSession: async () => fixture.session,
}));
vi.mock('@/lib/tenant/get-current-tenant', () => ({
  getCurrentTenant: async () => ({ tenant: { id: 't1', nome: 'Loja' } }),
}));
vi.mock('@vl6/infra', () => ({
  createServerContainer: () => ({
    useCases: { searchMembers: { execute: fixture.search } },
    repositories: { auditLog: { append: fixture.append } },
  }),
}));

import { GET } from './route';

function sessao(permissions: string[], uid: string) {
  return { user: { id: uid }, authContext: { uid, tenantId: 't1', permissions } };
}

describe('Exportação do relatório de Irmãos', () => {
  beforeEach(() => {
    fixture.search.mockReset();
    fixture.append.mockReset();
  });

  it('recusa o papel membro, que só tem member:read', async () => {
    fixture.session = sessao(['member:read'], 'irmao-comum');
    const r = await GET(new NextRequest('http://localhost/api/v1/admin/members/export?format=csv'));
    expect(r.status).toBe(403);
    expect(fixture.search).not.toHaveBeenCalled();
    expect(fixture.append).not.toHaveBeenCalled();
  });

  it('recusa quem não tem sessão', async () => {
    fixture.session = null;
    const r = await GET(new NextRequest('http://localhost/api/v1/admin/members/export'));
    expect(r.status).toBe(401);
  });

  it('libera a Administração e registra auditoria sem os dados exportados', async () => {
    fixture.session = sessao(['member:manage'], 'admin-1');
    fixture.search.mockResolvedValue({ items: [] });
    fixture.append.mockResolvedValue(undefined);
    const r = await GET(
      new NextRequest('http://localhost/api/v1/admin/members/export?format=csv&colunas=nome'),
    );
    expect(r.status).toBe(200);
    expect(fixture.append).toHaveBeenCalledTimes(1);
    const entrada = fixture.append.mock.calls[0]![0];
    expect(entrada.acao).toBe('member_report_exported');
    expect(entrada.usuarioId).toBe('admin-1');
    expect(entrada.valorNovo.linhas).toBe(0);
    expect(JSON.stringify(entrada)).not.toContain('email');
  });
});
