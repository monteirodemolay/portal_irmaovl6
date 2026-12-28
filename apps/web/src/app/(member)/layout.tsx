import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { DEFAULT_LOCALE } from '@vl6/shared';
import { AppShell } from '@/components/layout/app-shell';
import { buildNavSections } from '@/components/layout/nav-items';
import { SidebarBrand } from '@/components/layout/sidebar-brand';
import { SidebarInstitutionalLink } from '@/components/layout/sidebar-institutional-link';
import { ServerTopbarUser } from '@/components/layout/server-topbar-user';
import { getUpcomingEventsForPortal } from '@/lib/agenda/get-upcoming-events';
import { getCurrentSessionUnfiltered } from '@/lib/auth/get-current-session';
import {
  canSeePortalUnderConstruction,
  PORTAL_EM_APRIMORAMENTO_PATH,
} from '@/lib/auth/portal-construction-lock';
import { loginUrlWithRedirect } from '@/lib/auth/login-redirect';
import { isPresenceLinkPath } from '@/lib/auth/presence-link-exception';
import { roleDisplayLabel } from '@/lib/auth/role-display-label';
import { getDictionary } from '@/lib/i18n/get-dictionary';
import { resolveMemberDisplayName } from '@/lib/membership/resolve-display-name';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { getLegalAcceptanceStatus } from '@/lib/legal/get-legal-acceptance-status';
import { LEGAL_DOCUMENT_SLUGS, LEGAL_DOCUMENT_TITLES } from '@/lib/legal/document-slug';
import { AgendaProvider } from '@/modules/agenda/components/agenda-provider';
import {
  FirstAccessWelcomeOverlay,
  type PendingLegalDoc,
} from '@/modules/legal/components/first-access-welcome-overlay';
import { PATHNAME_HEADER } from '@/middleware';
import { CascaAvulsa } from '@/modules/public-home/components/casca-avulsa';
import { CascaIrmaoNovo, ehDestinoIrmaoEmoldurado } from '../admin/novo/casca-nova';

const TERMOS_E_PRIVACIDADE_PATH = '/irmaos/configuracoes/termos-e-privacidade';

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentSessionUnfiltered();
  if (!session) {
    // Preserva o destino (ex.: link direto de publicar a Palavra): sem isto,
    // depois do login a pessoa cai na tela inicial e perde o link.
    const headerList = await headers();
    redirect(loginUrlWithRedirect(headerList.get(PATHNAME_HEADER)));
  }

  if (!(await canSeePortalUnderConstruction(session))) {
    // Única exceção à trava: a página do link de confirmação de presença,
    // sem acesso às demais áreas (Luís, 19/12/2026). O topo é o do Site:
    // para quem a trava barra, o menu só traz as páginas públicas.
    const lockedHeaders = await headers();
    if (isPresenceLinkPath(lockedHeaders.get(PATHNAME_HEADER))) {
      return (
        <CascaAvulsa>
          <main className="px-4 py-6">{children}</main>
        </CascaAvulsa>
      );
    }
    redirect(PORTAL_EM_APRIMORAMENTO_PATH);
  }

  const container = createServerContainer();

  // Gate de reaceite obrigatório (docs/legal/04-sistema-de-versionamento.md
  // §4) — na própria página de aceite (`/irmaos/configuracoes/termos-e-privacidade`)
  // não mostra o overlay por cima, pra não duplicar a mesma ação: essa página
  // já tem seu próprio cartão de aceite.
  const headerList = await headers();
  const pathname = headerList.get(PATHNAME_HEADER) ?? '';
  const isOnTermosPage = pathname.startsWith(TERMOS_E_PRIVACIDADE_PATH);

  const layoutDataPromise = Promise.all([
    // Só a casca antiga do projetor usa este número; nas demais telas o
    // topo único já conta as notificações.
    ehDestinoIrmaoEmoldurado(pathname)
      ? Promise.resolve(0)
      : container.repositories.notification.countUnreadByRecipient(
          session.authContext.tenantId,
          session.authContext.uid,
        ),
    getCurrentTenant(),
    container.repositories.member.findByUserId(session.authContext.tenantId, session.user.id),
    getUpcomingEventsForPortal(),
  ]);

  const [legalStatus, layoutData] = await Promise.all([
    isOnTermosPage ? Promise.resolve([]) : getLegalAcceptanceStatus(session.authContext),
    layoutDataPromise,
  ]);
  const pendingStatuses = legalStatus.filter((doc) => doc.pendente);

  let pendingDocs: PendingLegalDoc[] = [];
  if (pendingStatuses.length > 0) {
    const versions = await Promise.all(
      pendingStatuses.map((status) =>
        container.useCases.listLegalDocumentVersions.execute(session.authContext, status.documento),
      ),
    );
    pendingDocs = pendingStatuses.map((status, index) => {
      const result = versions[index];
      const vigente = result?.ok ? result.value[0] : undefined;
      return {
        documento: status.documento,
        titulo: LEGAL_DOCUMENT_TITLES[status.documento],
        versao: status.versaoVigente ?? vigente?.versao ?? '',
        diffResumo: vigente?.diffResumo ?? null,
        markdown: vigente?.conteudoMarkdown ?? '',
        slug: LEGAL_DOCUMENT_SLUGS[status.documento],
      };
    });
  }
  // Primeiro acesso de verdade (nunca aceitou nenhum dos dois documentos) tem
  // tom de boas-vindas; reaceite de uma versão atualizada tem tom mais sóbrio
  // — mesmo overlay, textos diferentes (ver `FirstAccessWelcomeOverlay`).
  const isFirstAccess = pendingStatuses.length > 0 && pendingStatuses.every((s) => !s.aceitoEm);

  const [unreadCount, current, member, agendaEvents] = layoutData;

  const dictionary = getDictionary(current?.locale ?? DEFAULT_LOCALE);
  const tenantName = current?.tenant.nome ?? 'Portal do Irmão';
  const displayName = resolveMemberDisplayName(member, session.user.email);
  const canManageEvents = hasPermission(session.authContext, 'event:manage');

  // Destinos internos antigos abertos a partir do clone (evento, central
  // de avisos, Biblioteca, Conhecimento, Memória, Cartas, Conta, Meu
  // Espaço e links de notificação): mesma página, mesma URL, mesmos
  // gates acima (sessão, trava Luís/Dino, aceite legal) e mesmo
  // AgendaProvider, só sem a casca antiga. Ver admin/novo/casca-nova.
  if (ehDestinoIrmaoEmoldurado(pathname)) {
    return (
      <AgendaProvider events={agendaEvents} canManageEvents={canManageEvents}>
        <>
          <CascaIrmaoNovo>{children}</CascaIrmaoNovo>
          {pendingDocs.length > 0 && (
            <FirstAccessWelcomeOverlay
              displayName={displayName.split(' ')[0] ?? displayName}
              pendingDocs={pendingDocs}
              isFirstAccess={isFirstAccess}
            />
          )}
        </>
      </AgendaProvider>
    );
  }

  return (
    <AgendaProvider events={agendaEvents} canManageEvents={canManageEvents}>
      <>
        <AppShell
          brand={
            <SidebarBrand
              crestUrl={current?.branding.brasaoUrl ?? null}
              title="Portal do Irmão"
              subtitle={tenantName}
            />
          }
          sections={buildNavSections(
            session.authContext,
            session.role,
            dictionary,
            unreadCount,
            member?.situacao === 'ativo' && !!member.userId,
          )}
          sidebarFooter={
            current?.tenant.site && (
              <SidebarInstitutionalLink siteUrl={current.tenant.site} tenantName={tenantName} />
            )
          }
          topbarLeft={
            <div className="hidden leading-tight sm:block">
              <p className="text-muted text-[11px] font-medium uppercase tracking-wide">
                Área Restrita
              </p>
              <p className="font-display truncate text-sm font-semibold">{tenantName}</p>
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
        {pendingDocs.length > 0 && (
          <FirstAccessWelcomeOverlay
            displayName={displayName.split(' ')[0] ?? displayName}
            pendingDocs={pendingDocs}
            isFirstAccess={isFirstAccess}
          />
        )}
      </>
    </AgendaProvider>
  );
}
