import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth/get-current-session';
import { resolvePostLoginDestination } from '@/lib/auth/resolve-post-login-destination';

/**
 * Entrada pelo Portal (docs/architecture/26): com sessão, o mesmo destino
 * do pós-login; sem sessão, a página pública nova em `/inicio`, alimentada
 * pelos dados públicos do banco do Portal. O vl6.com.br no Wix continua
 * no ar como reserva até Luís aprovar o corte de domínio.
 */
export default async function RootPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/inicio');
  }
  redirect(resolvePostLoginDestination(session.authContext.tenantId));
}
