import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
import { NextResponse, type NextRequest } from 'next/server';
import type { AuthContext } from '@vl6/domain';
import { createServerContainer, getAdminFirestore } from '@vl6/infra';
import { errorToLogContext, logger } from '@vl6/shared';
import { withApiLogging } from '@/lib/api/with-api-logging';
import { syncWixNews } from '@/lib/content/sync-wix-news';
import { notifyNewsEditorsOfWixSync } from '@/lib/content/notify-wix-news-sync';
import { findWixPostId, findWixPostUrl, isValidWixWebhookToken } from '@/lib/content/wix-webhook';

export const runtime = 'nodejs';
export const maxDuration = 120;

const ROUTE = 'POST /api/integrations/wix/blog-post-published';

async function resolveTenantId(): Promise<string | null> {
  const configured = process.env.WIX_BLOG_WEBHOOK_TENANT_ID?.trim();
  if (configured) return configured;
  // Sem configuração explícita, só segue quando há exatamente uma Loja.
  const tenants = await getAdminFirestore().collection('tenants').limit(2).get();
  return tenants.size === 1 ? tenants.docs[0]!.id : null;
}

/**
 * Aviso do Wix: a automação "Post publicado" do blog de vl6.com.br (com a
 * condição de categoria Notícias) chama esta rota pela ação "Enviar
 * requisição HTTP". O Portal importa e publica a matéria na hora, sem
 * depender de cron, e aproveita para conferir o feed do blog. Protegida
 * pelo segredo `WIX_BLOG_WEBHOOK_SECRET`, enviado em `?token=`.
 */
export const POST = withApiLogging(ROUTE, async (request: NextRequest) => {
  // Cabeçalho primeiro (auditoria de 18/12/2026, M8): o `?token=` aparece
  // nos registros de requisição da Vercel. A URL continua aceita só até a
  // automação do Wix passar a enviar o cabeçalho, por ordem de Luís.
  const token = request.headers.get('x-vl6-token') ?? request.nextUrl.searchParams.get('token');
  if (!process.env.WIX_BLOG_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'webhook_secret_not_configured' }, { status: 500 });
  }
  if (!isValidWixWebhookToken(token, process.env.WIX_BLOG_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let payload: unknown = null;
  try {
    payload = await request.json();
  } catch {
    payload = null;
  }
  const postUrl = findWixPostUrl(payload);
  const postId = findWixPostId(payload);

  const tenantId = await resolveTenantId();
  if (!tenantId) {
    return NextResponse.json({ error: 'tenant_not_resolved' }, { status: 500 });
  }

  const authContext: AuthContext = {
    uid: 'system:wix-news-sync',
    tenantId,
    roleId: 'system',
    permissions: ['news:read', 'news:create', 'news:publish'],
  };
  const container = createServerContainer();

  try {
    const report = await syncWixNews(container, authContext, { postUrl, postId });
    for (const error of report.errors) {
      logger.error('Falha ao importar notícia do site VL6', {
        route: ROUTE,
        tenantId,
        url: error.url,
        titulo: error.titulo,
        error: error.message,
      });
    }
    if (report.imported.length > 0) {
      invalidarSitePublico('editorial');
      await notifyNewsEditorsOfWixSync(container, tenantId, report.imported);
    }
    logger.info('Aviso do Wix processado', {
      route: ROUTE,
      tenantId,
      postUrl,
      imported: report.imported.length,
      alreadyInPortal: report.alreadyInPortal,
      errors: report.errors.length,
    });
    return NextResponse.json({
      ok: true,
      imported: report.imported.map((item) => ({ titulo: item.titulo, publicado: item.publicado })),
      alreadyInPortal: report.alreadyInPortal,
      errors: report.errors.length,
    });
  } catch (error) {
    logger.error('Falha ao processar aviso do Wix', {
      route: ROUTE,
      tenantId,
      ...errorToLogContext(error),
    });
    return NextResponse.json({ ok: false, error: 'sync_failed' }, { status: 502 });
  }
});
