import { NextResponse, type NextRequest } from 'next/server';
import { createServerContainer } from '@vl6/infra';
import { getClientIp } from '@/lib/api/get-client-ip';
import { rateLimitResponse } from '@/lib/api/rate-limit-response';
import { RateLimiter } from '@/lib/api/rate-limiter';
import { withApiLogging } from '@/lib/api/with-api-logging';
import { buildPublicEntities } from '@/lib/paramasonic/public-entities';
import { TENANT_HOST_HEADER } from '@/middleware';

const limiter = new RateLimiter();

/**
 * Conteúdo aberto das entidades paramaçônicas (DeMolay, Filhas de Jó,
 * Fraternidade Feminina) para o site da Loja. Somente leitura, sem login,
 * resolvido pelo domínio da requisição. Só entidades com página pública
 * habilitada e só agenda com nível de acesso `publico`; nunca devolve dados
 * de integrantes. Ver `lib/paramasonic/public-entities.ts`.
 */
export const GET = withApiLogging('GET /api/v1/public/entidades', async (request: NextRequest) => {
  const limit = limiter.check(getClientIp(request), { limit: 60, windowMs: 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit);

  const container = createServerContainer();
  const host = request.headers.get(TENANT_HOST_HEADER) ?? request.headers.get('host') ?? '';
  const tenant = await container.useCases.resolveTenantByHost.execute(host);
  if (!tenant.ok) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  const now = new Date();
  const [entities, upcoming] = await Promise.all([
    container.repositories.paramasonicEntity.listByTenant(tenant.value.id),
    container.repositories.event.listUpcoming(tenant.value.id, now, { limit: 200 }),
  ]);

  return NextResponse.json(
    { entidades: buildPublicEntities(entities, upcoming.items, now) },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'Access-Control-Allow-Origin': '*',
      },
    },
  );
});
