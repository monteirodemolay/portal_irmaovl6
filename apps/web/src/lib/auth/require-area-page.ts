import 'server-only';
import { notFound } from 'next/navigation';
import type { Role } from '@vl6/domain';
import type { CurrentSession } from './get-current-session';
import { isAdminPathAllowed, isAdminTier } from './is-admin-tier';
import { requireSession } from './require-session';

/**
 * Proteção por página da Administração (auditoria de 18/12/2026, M1).
 *
 * O `app/admin/layout.tsx` decide pelo caminho, mas layout do Next não
 * roda de novo em navegação interna. Cada página que não tem verificação
 * própria de permissão chama esta função com o seu caminho fixo, para que
 * a regra valha mesmo sem o layout: papel administrativo, caminho
 * permitido para o papel e, quando houver, a regra extra da área. A trava
 * do Portal em construção já vem do `requireSession`.
 */
export async function requireAdminAreaPage(
  pathname: string,
  regraExtra?: (role: Role | null) => boolean,
): Promise<CurrentSession> {
  const session = await requireSession();
  if (!isAdminTier(session.role) || !isAdminPathAllowed(session.role, pathname)) {
    notFound();
  }
  if (regraExtra && !regraExtra(session.role)) {
    notFound();
  }
  return session;
}
