import { NextResponse, type NextRequest } from 'next/server';
import { withApiLogging } from '@/lib/api/with-api-logging';
import { revokeAllSessions, SESSION_COOKIE_NAME, verifySessionCookie } from '@/lib/auth/session';
import { SESSION_DOMAIN_MARKER, sessionCookieDomain } from '@/lib/auth/session-constants';

/**
 * Revoga a sessão corrente — inclusive sessões antigas do mesmo usuário
 * (docs/architecture/07-fluxo-autenticacao.md §7.8), não apenas o cookie
 * local.
 */
export const POST = withApiLogging('POST /api/v1/auth/logout', async (request: NextRequest) => {
  const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookie) {
    const decoded = await verifySessionCookie(cookie);
    if (decoded) {
      await revokeAllSessions(decoded.uid);
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  // Site único (20/12/2026): apaga também a sessão gravada no domínio da
  // Loja, que vale para o www e o portal ao mesmo tempo.
  const domain = sessionCookieDomain(request.headers.get('host'));
  if (domain) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    response.headers.append(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; Domain=${domain}; Max-Age=0; HttpOnly; SameSite=Lax${secure}`,
    );
    response.headers.append(
      'Set-Cookie',
      `${SESSION_DOMAIN_MARKER}=; Path=/; Domain=${domain}; Max-Age=0; HttpOnly; SameSite=Lax${secure}`,
    );
  }
  return response;
});
