import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { PLATFORM_TENANT_ID, type PermissionKey } from '@vl6/shared';
import { getCurrentSessionUnfiltered } from '@/lib/auth/get-current-session';
import { canSeeGestao } from '@/lib/auth/is-admin-tier';
import { canSeePortalUnderConstruction } from '@/lib/auth/portal-construction-lock';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session-constants';
import { buildGestaoAreas, podeAbrirPublicar } from '@/modules/admin/lib/admin-workspace';
import { podePublicarPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel-access';
import {
  itensGestaoSite,
  modulosDoIrmao,
  PLATAFORMA_ITENS,
  type ItemPortal,
  type ModuloPortal,
} from './portal-menu';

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
  /** Administrador Geral: sem Loja, só o Painel da Plataforma. */
  plataforma: boolean;
  /** Módulos do Irmão no menu e na busca, já filtrados por permissão. */
  modulos: ModuloPortal[];
  /** Grupo Gestão do menu, já filtrado por permissão. */
  gestao: ItemPortal[];
}

async function seguro<T>(carregar: () => Promise<T>): Promise<T | null> {
  try {
    return await carregar();
  } catch {
    return null;
  }
}

/** Uma leitura por página, mesmo quando o topo e o miolo perguntam. */
export const loadSiteSessao = cache(async (): Promise<SiteSessao | null> => {
  const cookieStore = await cookies();
  if (!cookieStore.has(SESSION_COOKIE_NAME)) return null;

  const session = await getCurrentSessionUnfiltered();
  if (!session) return null;

  if (session.authContext.tenantId === PLATFORM_TENANT_ID) {
    return {
      nome: 'Administrador Geral',
      fotoUrl: null,
      naoLidas: 0,
      liberado: false,
      plataforma: true,
      modulos: [],
      gestao: PLATAFORMA_ITENS,
    };
  }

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
  const base = {
    nome: member?.nomeCompleto ?? 'Irmão',
    fotoUrl: member?.fotoUrl ?? null,
    naoLidas: naoLidas ?? 0,
    liberado,
    plataforma: false,
  };
  if (!liberado) return { ...base, modulos: [], gestao: [] };

  const pode = (permissao: PermissionKey) => hasPermission(ctx, permissao);
  const painel = canSeeGestao(session.role);
  return {
    ...base,
    modulos: modulosDoIrmao(pode),
    gestao: itensGestaoSite({
      painel,
      publicar: painel && podeAbrirPublicar(ctx, session.role),
      modulos: painel ? buildGestaoAreas(ctx, session.role) : [],
      // A conferência do cargo lê o banco: só para quem já vê a Gestão.
      publicarPalavra:
        pode('news:create') || (painel && (await podePublicarPalavraDoVeneravel(ctx))),
    }),
  };
});
