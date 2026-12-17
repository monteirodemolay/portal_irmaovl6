import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { PATHNAME_HEADER } from '@/middleware';
import {
  getCurrentSessionUnfiltered,
  type CurrentSession,
} from './get-current-session';
import { loginUrlWithRedirect } from './login-redirect';
import {
  canSeePortalUnderConstruction,
  PORTAL_EM_APRIMORAMENTO_PATH,
} from './portal-construction-lock';

/** Redireciona para /login se não houver sessão válida — uso em Server Components protegidos. */
export async function requireSession(): Promise<CurrentSession> {
  const session = await getCurrentSessionUnfiltered();
  if (!session) {
    const headerList = await headers();
    redirect(loginUrlWithRedirect(headerList.get(PATHNAME_HEADER)));
  }
  if (!(await canSeePortalUnderConstruction(session))) {
    redirect(PORTAL_EM_APRIMORAMENTO_PATH);
  }
  return session;
}
