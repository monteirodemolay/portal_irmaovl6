import { hasPermission } from '@vl6/domain';
import { requireAdminAreaPage } from '@/lib/auth/require-area-page';
import { canSeeGestao } from '@/lib/auth/is-admin-tier';
import { PublishEventTest } from '@/modules/admin/components/publish-event-test';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Publicar pelo Evento · Gestão VL6' };

/** Publicar de dentro do Evento, em quatro passos (fatia 1B aprovada em 18/12/2026). */
export default async function PublicarPeloEventoPage() {
  const session = await requireAdminAreaPage('/admin/novo/evento', canSeeGestao);
  return (
    <PublishEventTest
      canCreate={
        hasPermission(session.authContext, 'event:create') &&
        hasPermission(session.authContext, 'event:read')
      }
    />
  );
}
