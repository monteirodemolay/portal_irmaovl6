import 'server-only';
import { cookies } from 'next/headers';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getCurrentSessionUnfiltered } from '@/lib/auth/get-current-session';
import { canSeeAdministracao, isAdminPathAllowed } from '@/lib/auth/is-admin-tier';
import { canSeePortalUnderConstruction } from '@/lib/auth/portal-construction-lock';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session-constants';
import type { PermissoesGestaoSite } from './portal-menu';

/**
 * O que o topo do Site precisa saber do Irmão logado (site único,
 * 20/12/2026). Sem cookie de sessão não há nenhuma leitura no banco:
 * o visitante anônimo continua com a página pública de sempre. Com
 * sessão, só nome, foto, avisos não lidos e as portas permitidas, nada
 * de dado fechado vai para o HTML além do que o próprio Irmão já vê.
 */
export interface SiteSessao {
  nome: string;
  fotoUrl: string | null;
  naoLidas: number;
  /** Falso quando a trava do Portal barra este Irmão. */
  liberado: boolean;
  gestao: PermissoesGestaoSite;
}

async function seguro<T>(carregar: () => Promise<T>): Promise<T | null> {
  try {
    return await carregar();
  } catch {
    return null;
  }
}

export async function loadSiteSessao(): Promise<SiteSessao | null> {
  const cookieStore = await cookies();
  if (!cookieStore.has(SESSION_COOKIE_NAME)) return null;

  const session = await getCurrentSessionUnfiltered();
  if (!session) return null;

  const container = createServerContainer();
  const tenantId = session.authContext.tenantId;
  const memberId = session.user.memberId;
  const member =
    (memberId ? await seguro(() => container.repositories.member.findById(memberId)) : null) ??
    (await seguro(() => container.repositories.member.findByUserId(tenantId, session.user.id))) ??
    (await seguro(() =>
      container.repositories.member.findByUserId(tenantId, session.authContext.uid),
    ));

  const [liberado, naoLidas] = await Promise.all([
    canSeePortalUnderConstruction(session),
    seguro(() =>
      container.repositories.notification.countUnreadByRecipient(tenantId, session.authContext.uid),
    ),
  ]);

  const ctx = session.authContext;
  return {
    nome: member?.nomeCompleto ?? 'Irmão',
    fotoUrl: member?.fotoUrl ?? null,
    naoLidas: naoLidas ?? 0,
    liberado,
    gestao: liberado
      ? {
          administracao: canSeeAdministracao(session.role),
          evento: hasPermission(ctx, 'event:create'),
          publicacoes:
            (hasPermission(ctx, 'news:create') ||
              hasPermission(ctx, 'announcement:create') ||
              hasPermission(ctx, 'event:create')) &&
            isAdminPathAllowed(session.role, '/admin/publicacoes'),
          cuidarIrmaos:
            hasPermission(ctx, 'member:update') &&
            isAdminPathAllowed(session.role, '/admin/pessoas/irmaos'),
          guardarMemoria:
            hasPermission(ctx, 'archiveItem:create') &&
            isAdminPathAllowed(session.role, '/admin/acervo/publicar'),
          biblioteca: hasPermission(ctx, 'libraryItem:manage'),
          publicarPalavra: hasPermission(ctx, 'news:create'),
        }
      : {
          administracao: false,
          evento: false,
          publicacoes: false,
          cuidarIrmaos: false,
          guardarMemoria: false,
          biblioteca: false,
          publicarPalavra: false,
        },
  };
}
