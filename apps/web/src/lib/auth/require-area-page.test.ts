import { beforeEach, describe, expect, it, vi } from 'vitest';

const fixture = vi.hoisted(() => ({ role: null as unknown }));

vi.mock('server-only', () => ({}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NOT_FOUND');
  },
}));
vi.mock('./require-session', () => ({
  requireSession: async () => ({ role: fixture.role, authContext: { uid: 'u1' } }),
}));

import { requireAdminAreaPage } from './require-area-page';

const membro = { sistemico: true, chave: 'membro', permissoes: ['member:read', 'news:read'] };
const admin = { sistemico: true, chave: 'admin', permissoes: [] };
const bibliotecario = { sistemico: true, chave: 'bibliotecario', permissoes: ['member:read'] };

describe('requireAdminAreaPage', () => {
  beforeEach(() => {
    fixture.role = null;
  });

  it('barra Irmão comum mesmo sem passar pelo layout', async () => {
    fixture.role = membro;
    await expect(requireAdminAreaPage('/admin/configuracoes/geral')).rejects.toThrow('NOT_FOUND');
  });

  it('deixa a Administração passar', async () => {
    fixture.role = admin;
    await expect(requireAdminAreaPage('/admin/configuracoes/geral')).resolves.toMatchObject({
      role: admin,
    });
  });

  it('respeita o caminho restrito do Bibliotecário', async () => {
    fixture.role = bibliotecario;
    await expect(requireAdminAreaPage('/admin/pessoas/irmaos')).rejects.toThrow('NOT_FOUND');
  });

  it('aplica a regra extra da área', async () => {
    fixture.role = admin;
    await expect(requireAdminAreaPage('/admin/novo/administracao', () => false)).rejects.toThrow(
      'NOT_FOUND',
    );
  });
});
