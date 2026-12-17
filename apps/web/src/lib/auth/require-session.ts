import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { PATHNAME_HEADER } from '@/middleware';
import { getCurrentSession, type CurrentSession } from './get-current-session';
import { loginUrlWithRedirect } from './login-redirect';

/** Redireciona para /login se não houver sessão válida — uso em Server Components protegidos. */
export async function requireSession(): Promise<CurrentSession> {
  const session = await getCurrentSession();
  if (!session) {
    const headerList = await headers();
    redirect(loginUrlWithRedirect(headerList.get(PATHNAME_HEADER)));
  }
  return session;
}
