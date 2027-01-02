import { describe, expect, it, vi } from 'vitest';

const fx = vi.hoisted(() => ({ session: vi.fn(), can: vi.fn(), db: vi.fn() }));
vi.mock('@/lib/auth/get-current-session', () => ({ getCurrentSession: fx.session }));
vi.mock('@vl6/domain', () => ({ hasPermission: fx.can }));
vi.mock('@vl6/infra', () => ({ getAdminFirestore: fx.db }));

import { GET } from './route';

describe('inventário do Blob', () => {
  it('nega sem sessão e sem tenant:manage, sem tocar no banco', async () => {
    fx.session.mockResolvedValueOnce(null);
    expect((await GET()).status).toBe(403);
    fx.session.mockResolvedValueOnce({ authContext: {} });
    fx.can.mockReturnValueOnce(false);
    expect((await GET()).status).toBe(403);
    expect(fx.db).not.toHaveBeenCalled();
  });

  it('só lê: acha URL e chave do Blob e não chama escrita', async () => {
    fx.session.mockResolvedValue({ authContext: {} });
    fx.can.mockReturnValue(true);
    const write = vi.fn();
    fx.db.mockReturnValue({
      collection: (name: string) => ({
        limit: () => ({
          get: async () => ({
            size: name === 'members' ? 1 : 0,
            docs:
              name === 'members'
                ? [
                    {
                      id: 'm1',
                      data: () => ({
                        fotoUrl: 'https://x.public.blob.vercel-storage.com/tenants/t/members/a.jpg',
                        extra: { storageKey: 'tenants/t/y.png' },
                      }),
                    },
                  ]
                : [],
          }),
        }),
        doc: () => ({ update: write, set: write }),
      }),
    });
    const body = await (await GET()).json();
    expect(body.totalReferencias).toBe(2);
    expect(body.porColecao[0]).toMatchObject({ colecao: 'members', comReferencia: 1 });
    expect(write).not.toHaveBeenCalled();
  });
});
