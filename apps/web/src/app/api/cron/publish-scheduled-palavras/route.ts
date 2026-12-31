import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
import { NextResponse, type NextRequest } from 'next/server';
import { createServerContainer, getAdminFirestore } from '@vl6/infra';
import { logger } from '@vl6/shared';
import { requireCronSecret } from '@/lib/api/require-cron-secret';
import { withApiLogging } from '@/lib/api/with-api-logging';
import { publicarAgendadosEInformarProxima } from '@/modules/publicacao/lib/publicar-agendados';

const ROUTE = 'GET /api/cron/publish-scheduled-palavras';

export const maxDuration = 300;

/**
 * Publica a Palavra do Venerável agendada para o dia, à meia-noite de
 * Brasília (03:00 UTC), no Portal do Irmão e no Wix público. Palavras
 * agendadas para mais tarde no dia também entram ao abrir o Portal
 * (Início/página da Palavra chamam a mesma rotina). Os acontecimentos com
 * publicação marcada na ficha saem pela mesma porta.
 */
export const GET = withApiLogging(ROUTE, async (request: NextRequest) => {
  const denied = requireCronSecret(request);
  if (denied) return denied;

  const db = getAdminFirestore();
  const container = createServerContainer();
  const tenants = await db.collection('tenants').get();
  let publicadas = 0;
  for (const tenantDoc of tenants.docs) {
    publicadas += (await publicarAgendadosEInformarProxima(container, tenantDoc.id)).publicadas;
  }
  if (publicadas > 0) invalidarSitePublico();
  logger.info('Publicações agendadas publicadas', { route: ROUTE, publicadas });
  return NextResponse.json({ publicadas });
});
