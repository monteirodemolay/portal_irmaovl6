import { beforeEach, describe, expect, it, vi } from 'vitest';

const fixture = vi.hoisted(() => ({
  user: null as unknown,
  member: null as unknown,
}));

vi.mock('server-only', () => ({}));
vi.mock('react', async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  cache: <T>(fn: T) => fn,
}));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => ({ value: 'cookie-valido' }) }),
}));
vi.mock('./session', () => ({
  SESSION_COOKIE_NAME: '__vl6_session',
  verifySessionCookie: async () => ({ uid: 'u1', tenantId: 't1', permissions: [] }),
}));
vi.mock('./build-auth-context', () => ({
  buildAuthContext: (d: { uid: string }) => ({ uid: d.uid, tenantId: 't1', permissions: [] }),
}));
vi.mock('@vl6/infra', () => ({
  setAuditRequestContextProvider: () => undefined,
  createServerContainer: () => ({
    repositories: {
      user: { findById: async () => fixture.user },
      role: { findById: async () => ({ chave: 'membro' }) },
      member: { findById: async () => fixture.member },
    },
  }),
}));

import { getCurrentSessionUnfiltered } from './get-current-session';

describe('Leitura da sessão', () => {
  beforeEach(() => {
    fixture.user = { id: 'u1', memberId: 'm1', roleId: 'r1', statusConta: 'active' };
    fixture.member = { id: 'm1', situacao: 'ativo' };
  });

  it('mantém a sessão do Irmão ativo', async () => {
    expect(await getCurrentSessionUnfiltered()).not.toBeNull();
  });

  it('derruba a sessão do Irmão In Memoriam mesmo com cookie válido', async () => {
    fixture.member = { id: 'm1', situacao: 'falecido' };
    expect(await getCurrentSessionUnfiltered()).toBeNull();
  });

  it('derruba a sessão de conta bloqueada', async () => {
    fixture.user = { id: 'u1', memberId: 'm1', roleId: 'r1', statusConta: 'blocked' };
    expect(await getCurrentSessionUnfiltered()).toBeNull();
  });
});
