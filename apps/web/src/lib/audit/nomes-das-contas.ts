import 'server-only';
import { unstable_cache } from 'next/cache';
import { createServerContainer } from '@vl6/infra';

/**
 * Nome de cada conta (o do Irmão, ou o e-mail), guardado por 10 minutos:
 * a Auditoria mostra muitas linhas e não precisa reler cada pessoa.
 */
export const nomesDasContas = unstable_cache(
  async (tenantId: string): Promise<Record<string, string>> => {
    const container = createServerContainer();
    const [usuarios, membros] = await Promise.all([
      container.repositories.user.listByTenant(tenantId, { incluirContaTeste: true }),
      container.repositories.member.search({ tenantId, incluirContaTeste: true }, { limit: 600 }),
    ]);
    const nomes = new Map(membros.items.map((m) => [m.id, m.nomeCompleto]));
    const mapa: Record<string, string> = {
      'self-claim': 'Autoatendimento (Reivindicar meu cadastro)',
    };
    for (const u of usuarios) mapa[u.id] = (u.memberId ? nomes.get(u.memberId) : null) ?? u.email;
    return mapa;
  },
  ['nomes-das-contas-v1'],
  { revalidate: 600 },
);
