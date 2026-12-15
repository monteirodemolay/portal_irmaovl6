import { NextResponse, type NextRequest } from 'next/server';
import type { AuthContext } from '@vl6/domain';
import { createServerContainer, getAdminFirestore } from '@vl6/infra';
import { logger } from '@vl6/shared';
import { requireCronSecret } from '@/lib/api/require-cron-secret';
import { withApiLogging } from '@/lib/api/with-api-logging';
import { reconcilePublishedNewsArchive } from '@/lib/content/reconcile-news-archive';
import { syncWixNews } from '@/lib/content/sync-wix-news';
import { notifyNewsEditorsOfWixSync } from '@/lib/content/notify-wix-news-sync';

const ROUTE = 'GET /api/cron/reconcile-news-archive';

export const maxDuration = 300;

/**
 * Auto-reparo recorrente da cadeia Notícias → Eventos → Acervo. Notícias
 * publicadas sem eventId só são vinculadas quando título + proximidade de
 * data produzem correspondência inequívoca. Registros ambíguos ficam no
 * relatório; a rotina nunca inventa data/local ou cria Evento fictício.
 *
 * Antes de reconciliar, confere o blog do site VL6 (`syncWixNews`) e traz
 * as notícias que o aviso da automação do Wix não tenha entregue. Fica
 * nesta rotina para não criar um cron a mais; uma falha aqui não impede a
 * reconciliação.
 */
export const GET = withApiLogging(ROUTE, async (request: NextRequest) => {
  const denied = requireCronSecret(request);
  if (denied) return denied;

  const db = getAdminFirestore();
  const container = createServerContainer();
  const tenants = await db.collection('tenants').get();

  const totals = {
    tenants: 0,
    scanned: 0,
    alreadySynced: 0,
    autoLinked: 0,
    synced: 0,
    unresolved: 0,
    importedMedia: 0,
    skippedMedia: 0,
    errors: 0,
    wixImported: 0,
    wixErrors: 0,
  };

  for (const tenantDoc of tenants.docs) {
    const authContext: AuthContext = {
      uid: 'system:news-archive-reconciler',
      tenantId: tenantDoc.id,
      roleId: 'system',
      permissions: [
        'event:read',
        'news:read',
        'news:create',
        'news:publish',
        'news:update',
        'archiveItem:create',
        'archiveItem:update',
        'archiveItem:publish',
        'archiveMedia:create',
        'mediaAsset:create',
      ],
    };

    try {
      const wix = await syncWixNews(container, authContext);
      totals.wixImported += wix.imported.length;
      totals.wixErrors += wix.errors.length;
      for (const error of wix.errors) {
        logger.error('Falha ao importar notícia do site VL6', {
          route: ROUTE,
          tenantId: tenantDoc.id,
          url: error.url,
          titulo: error.titulo,
          error: error.message,
        });
      }
      if (wix.imported.length > 0) {
        await notifyNewsEditorsOfWixSync(container, tenantDoc.id, wix.imported);
      }
    } catch (error) {
      totals.wixErrors += 1;
      logger.error('Falha ao conferir o blog do site VL6', {
        route: ROUTE,
        tenantId: tenantDoc.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    const report = await reconcilePublishedNewsArchive(container, authContext);
    totals.tenants += 1;
    totals.scanned += report.scanned;
    totals.alreadySynced += report.alreadySynced;
    totals.autoLinked += report.autoLinked;
    totals.synced += report.synced;
    totals.unresolved += report.unresolved;
    totals.importedMedia += report.importedMedia;
    totals.skippedMedia += report.skippedMedia;
    totals.errors += report.errors.length;

    for (const error of report.errors) {
      logger.error('Falha ao reconciliar notícia com Acervo', {
        route: ROUTE,
        tenantId: tenantDoc.id,
        newsId: error.newsId,
        titulo: error.titulo,
        error: error.message,
      });
    }
  }

  logger.info('Reconciliação automática Notícias → Acervo concluída', { route: ROUTE, ...totals });
  return NextResponse.json(totals);
});
