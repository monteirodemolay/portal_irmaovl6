import { hasPermission } from '@vl6/domain';
import { NewBackendHome } from '@/modules/admin/components/new-backend-home';
import { ADMIN_TOOLS } from '@/modules/admin/lib/admin-tool-directory';
import { canUseAdminTool } from '@/modules/admin/lib/admin-workspace';
import { loadDashboardOverview } from '@/modules/admin/lib/load-dashboard-overview';
import { requireAdminAreaPage } from '@/lib/auth/require-area-page';
import { canSeeGestao } from '@/lib/auth/is-admin-tier';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { createServerContainer } from '@vl6/infra';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Gestão VL6 · Publicar Evento' };

export default async function NewBackendPage() {
  const [session, data] = await Promise.all([
    requireAdminAreaPage('/admin/novo', canSeeGestao),
    loadDashboardOverview(),
  ]);
  const container = createServerContainer();
  const [unreadNotifications, member, activeBoard] = await Promise.all([
    container.repositories.notification.countUnreadByRecipient(
      session.authContext.tenantId,
      session.authContext.uid,
    ),
    container.repositories.member.findByUserId(session.authContext.tenantId, session.user.id),
    hasPermission(session.authContext, 'boardTerm:read')
      ? container.useCases.getActiveBoard.execute(session.authContext)
      : Promise.resolve(null),
  ]);
  const veneravel = activeBoard?.seats.find((seat) => seat.assignment.cargo === 'veneravel_mestre');
  const tools = ADMIN_TOOLS.filter((tool) =>
    canUseAdminTool(tool, session.authContext, session.role),
  ).map(({ href, label, description, area, tier }) => ({ href, label, description, area, tier }));

  return (
    <NewBackendHome
      data={data}
      tools={tools}
      canPublishPalavra={hasPermission(session.authContext, 'news:create')}
      permissions={session.authContext.permissions}
      unreadNotifications={unreadNotifications}
      isActiveMember={member?.situacao === 'ativo' && !!member.userId}
      canCreateEvent={
        hasPermission(session.authContext, 'event:create') &&
        hasPermission(session.authContext, 'event:read')
      }
      profile={
        member
          ? {
              id: member.id,
              nomeCompleto: member.nomeCompleto,
              fotoUrl: member.fotoUrl,
              grau: MEMBER_DEGREE_LABELS[member.grau],
              profissao: member.profissao,
              empresa: member.empresa,
            }
          : null
      }
      governance={
        activeBoard
          ? {
              termId: activeBoard.term.id,
              termName: activeBoard.term.nome,
              veneravelName: veneravel?.member.nomeCompleto ?? null,
              veneravelPhotoUrl: veneravel?.member.fotoUrl ?? null,
            }
          : null
      }
    />
  );
}
