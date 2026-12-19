import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createServerContainer } from '@vl6/infra';
import type { Role, User } from '@vl6/domain';
import { somarPermissoes, type PerfilGestaoKey } from '@vl6/shared';
import { papelEfetivo, perfisDoUsuario } from './perfis-efetivos';
import { buildAuthContext } from './build-auth-context';
import { SESSION_COOKIE_NAME, verifySessionCookie } from './session';
import { isTerminalMemberSituation } from './terminal-situation';
// Registra como a Auditoria lê aparelho, IP e tela da requisição.
import '@/lib/audit/audit-request-context';

export interface CurrentSession {
  user: User;
  /** Papel efetivo: o papel do Irmão com os perfis da Gestão somados. */
  role: Role | null;
  authContext: ReturnType<typeof buildAuthContext>;
  /** Perfis da Gestão VL6 do Irmão (dados à mão e do cargo vigente). */
  perfis: PerfilGestaoKey[];
}

/**
 * Lê e valida o cookie de sessão da requisição atual. `null` se
 * ausente/inválido/expirado. Memoizado por requisição (`cache` do React):
 * layout, página e componentes chamam isto várias vezes na mesma
 * renderização, e cada chamada sem memoização relia `users` e `roles` no
 * Firestore — leitura repetida que pesa na cota diária.
 */
export const getCurrentSessionUnfiltered = cache(
  async (): Promise<CurrentSession | null> => {
    try {
      return await loadCurrentSession();
    } catch {
      // Banco indisponível/cota estourada: trata como sem sessão em vez de
      // derrubar a página com "Algo deu errado".
      return null;
    }
  },
);

/**
 * Sessão utilizável na área fechada. Durante a trava temporária do Portal
 * do Irmão, quem não for Luís ou Dino é tratado como sem sessão nas APIs
 * e leituras fechadas. O Site público não depende desta função para
 * mostrar conteúdo público. Destravar: PORTAL_IRMAO_LIBERADO=1.
 */
export const getCurrentSession = cache(async (): Promise<CurrentSession | null> => {
  const session = await getCurrentSessionUnfiltered();
  if (!session) return null;
  const { canSeePortalUnderConstruction } = await import(
    './portal-construction-lock'
  );
  return (await canSeePortalUnderConstruction(session)) ? session : null;
});

async function loadCurrentSession(): Promise<CurrentSession | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!cookie) return null;

  const decoded = await verifySessionCookie(cookie);
  if (!decoded) return null;

  const container = createServerContainer();
  const user = await container.repositories.user.findById(decoded.uid);
  if (!user || user.statusConta !== 'active') return null;

  const [role, member] = await Promise.all([
    container.repositories.role.findById(user.roleId),
    user.memberId ? container.repositories.member.findById(user.memberId) : null,
  ]);
  // Irmão In Memoriam ou desligado não usa mais a área fechada, mesmo com
  // cookie ainda válido de antes do registro da situação.
  if (member && isTerminalMemberSituation(member.situacao)) return null;

  const perfis = await perfisDoUsuario(user);
  const base = buildAuthContext(decoded);
  const authContext =
    perfis.length > 0
      ? { ...base, permissions: somarPermissoes(base.permissions, perfis) }
      : base;
  return { user, role: papelEfetivo(role, perfis), authContext, perfis };
}
