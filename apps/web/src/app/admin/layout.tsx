import { headers } from 'next/headers';
import { podePublicarPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel-access';
import { notFound, redirect } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { DEFAULT_LOCALE } from '@vl6/shared';
import { AppShell } from '@/components/layout/app-shell';
import Link from 'next/link';
import { ArrowLeft } from '@vl6/ui';
import { buildAdminNavSections } from '@/components/layout/admin-navigation';
import { SidebarBrand } from '@/components/layout/sidebar-brand';
import { AdminCommandPalette } from '@/modules/admin/components/admin-command-palette';
import { ADMIN_TOOLS } from '@/modules/admin/lib/admin-tool-directory';
import { canUseAdminTool } from '@/modules/admin/lib/admin-workspace';
import { SidebarInstitutionalLink } from '@/components/layout/sidebar-institutional-link';
import { SidebarPresentationLink } from '@/components/layout/sidebar-presentation-link';
import { ServerTopbarUser } from '@/components/layout/server-topbar-user';
import {
  canSeeAdministracao,
  canSeeGestao,
  isAdminPathAllowed,
  isAdminTier,
} from '@/lib/auth/is-admin-tier';
import { requireSession } from '@/lib/auth/require-session';
import {
  canSeePortalUnderConstruction,
  PORTAL_EM_APRIMORAMENTO_PATH,
} from '@/lib/auth/portal-construction-lock';
import { roleDisplayLabel } from '@/lib/auth/role-display-label';
import { getDictionary } from '@/lib/i18n/get-dictionary';
import { resolveMemberDisplayName } from '@/lib/membership/resolve-display-name';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { PATHNAME_HEADER } from '@/middleware';
import { CascaGestaoNova, ehDestinoGestaoEmoldurado } from './novo/casca-nova';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get(PATHNAME_HEADER) ?? '';

  // Clone do Site com login em pop-up: esta rota exata precisa abrir
  // deslogada para mostrar só a fachada pública e o login na mesma
  // página. A decisão de sessão e trava mora na própria página, no
  // servidor; nenhuma outra tela do clone ou da Administração abre
  // sem sessão por esta exceção.
  if (pathname === '/admin/novo/teste-irmao/site-logado') {
    return <>{children}</>;
  }

  const session = await requireSession();

  // Clone do Portal do Irmão e suas telas (Etapa 1: Agenda, Avisos,
  // Palavra e Notícias, Editar Perfil): sem Central e sem menu de
  // Gestão, topo fino em admin/novo/layout.tsx. A trava autorizada por
  // Luís continua valendo aqui: só Luís e Dino veem o Portal em
  // construção, os demais Irmãos caem no aviso institucional.
  if (pathname === '/admin/novo/teste-irmao' || pathname.startsWith('/admin/novo/teste-irmao/')) {
    if (!(await canSeePortalUnderConstruction(session))) {
      redirect(PORTAL_EM_APRIMORAMENTO_PATH);
    }
    return <>{children}</>;
  }

  if (!isAdminTier(session.role)) {
    notFound();
  }
  if (!isAdminPathAllowed(session.role, pathname)) {
    notFound();
  }

  // Rota paralela da Gestão VL6: sem a casca antiga da Central de
  // Administração. Autenticação e permissão acima continuam valendo;
  // o topo no padrão do Site Novo mora em admin/novo/layout.tsx.
  // Vale para toda a subárvore, inclusive /admin/novo/administracao,
  // que antes recebia a casca antiga por cima da nova.
  if (
    (pathname === '/admin/novo/administracao' ||
      pathname.startsWith('/admin/novo/administracao/')) &&
    !canSeeAdministracao(session.role)
  ) {
    notFound();
  }
  if (pathname === '/admin/novo' && !canSeeGestao(session.role)) {
    notFound();
  }
  if (pathname === '/admin/novo' || pathname.startsWith('/admin/novo/')) {
    return <>{children}</>;
  }

  // Destinos internos antigos abertos a partir da Administração nova
  // (Cuidar dos Irmãos, Guardar na Memória, Biblioteca administrativa,
  // Formação, Avisos, Auditoria, fila e ferramentas permitidas): mesma
  // página, mesma URL e mesmos gates acima (papel administrativo e
  // caminho permitido, inclusive a restrição do Bibliotecário), só sem
  // a casca antiga da Central. Ver admin/novo/casca-nova.
  if (ehDestinoGestaoEmoldurado(pathname)) {
    return (
      <CascaGestaoNova
        podeAdministracao={canSeeAdministracao(session.role)}
        podePublicarPalavra={await podePublicarPalavraDoVeneravel(session.authContext)}
      >
        {children}
      </CascaGestaoNova>
    );
  }

  const container = createServerContainer();
  const [unreadCount, current, member] = await Promise.all([
    container.repositories.notification.countUnreadByRecipient(
      session.authContext.tenantId,
      session.authContext.uid,
    ),
    getCurrentTenant(),
    container.repositories.member.findByUserId(session.authContext.tenantId, session.user.id),
  ]);

  const dictionary = getDictionary(current?.locale ?? DEFAULT_LOCALE);
  const tenantName = current?.tenant.nome ?? 'Portal do Irmão';
  const displayName = resolveMemberDisplayName(member, session.user.email);
  const paletteTools = ADMIN_TOOLS.filter((tool) =>
    canUseAdminTool(tool, session.authContext, session.role),
  ).map(({ href, label, group, description }) => ({ href, label, group, description }));

  return (
    <AppShell
      brand={
        <SidebarBrand
          crestUrl={current?.branding.brasaoUrl ?? null}
          title="Central de Administração"
          subtitle={tenantName}
        />
      }
      sections={buildAdminNavSections(session.authContext, session.role)}
      sidebarFooter={
        <div className="space-y-3">
          <Link
            href="/dashboard"
            className="focus-visible:ring-offset-primary flex min-h-12 w-full items-center gap-3 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:border-white/40 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 active:bg-white/25"
          >
            <ArrowLeft size={18} aria-hidden="true" className="shrink-0" />
            <span>Voltar ao Portal</span>
          </Link>
          <SidebarPresentationLink />
          {current?.tenant.site && (
            <SidebarInstitutionalLink siteUrl={current.tenant.site} tenantName={tenantName} />
          )}
        </div>
      }
      topbarLeft={
        <div className="flex items-center gap-3">
          <div className="hidden leading-tight sm:block">
            <p className="text-muted text-[11px] font-medium uppercase tracking-wide">
              {dictionary.nav.adminPanelTitle}
            </p>
            <p className="font-display truncate text-sm font-semibold">{tenantName}</p>
          </div>
          <AdminCommandPalette tools={paletteTools} />
        </div>
      }
      topbarRight={
        <ServerTopbarUser
          authContext={session.authContext}
          displayName={displayName}
          fotoUrl={member?.fotoUrl ?? null}
          roleLabel={roleDisplayLabel(session.role)}
          email={session.user.email}
          grau={member?.grau ?? null}
          memberId={member?.id ?? null}
          unreadCount={unreadCount}
        />
      }
    >
      {children}
    </AppShell>
  );
}
