import { notFound } from 'next/navigation';
import { requireAdminAreaPage } from '@/lib/auth/require-area-page';
import { canSeeGestao } from '@/lib/auth/is-admin-tier';
import { PUBLICAR_HREF } from '@/modules/admin/lib/admin-tool-directory';
import { podeAbrirPublicar } from '@/modules/admin/lib/admin-workspace';
import { PortaPublicar } from '@/modules/publicacao/components/porta-publicar';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Publicar · Gestão VL6' };

/**
 * Porta única de publicação (31/12/2026). Desde 01/01/2027 é um botão da
 * Gestão, não um módulo: o que se publica mora no módulo do seu assunto.
 */
export default async function PublicarPage() {
  const session = await requireAdminAreaPage(PUBLICAR_HREF, canSeeGestao);
  if (!podeAbrirPublicar(session.authContext, session.role)) notFound();
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <PortaPublicar session={session} />
    </div>
  );
}
