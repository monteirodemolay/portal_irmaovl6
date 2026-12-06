import type { PermissionKey } from '@vl6/shared';
import { hasPermission, type AuthContext, type Role } from '@vl6/domain';
import { Compass, Globe, LayoutDashboard, Megaphone, Plus, Users, Wrench } from '@vl6/ui';
import { buildAdvancedGroups } from '@/modules/admin/lib/admin-workspace';
import { PUBLISH_TYPES } from '@/modules/admin/lib/publish-types';
import { isAdminPathAllowed, isAdminTier } from '@/lib/auth/is-admin-tier';
import type { AppShellNavSection } from './app-shell';

/**
 * Menu do painel: cinco entradas fixas (Publicar, Irmãos, Acervo, Portal, Sistema)
 * mais o botão "Nova publicação". A navegação não concede permissões: cada destino
 * mantém seu gate no servidor, e o menu só esconde o que o perfil não pode usar.
 */
export function buildAdminNavSections(ctx: AuthContext, role: Role | null): AppShellNavSection[] {
  if (!isAdminTier(role)) return [];
  const any = (permissions: PermissionKey[]) => permissions.some((p) => hasPermission(ctx, p));
  const canPublishSomething = any(PUBLISH_TYPES.map((type) => type.permission));
  const areas = [
    { href: '/admin', label: 'Início', icon: LayoutDashboard, allowed: true },
    {
      href: '/admin/publicacoes',
      label: 'Publicar',
      icon: Megaphone,
      activePaths: [
        '/admin/publicar',
        '/admin/conteudo/avisos',
        '/admin/conteudo/noticias',
        '/admin/comunicacao/central',
      ],
      allowed: any([
        'event:read',
        'announcement:read',
        'news:read',
        'communication:manage',
        'archiveItem:create',
      ]),
    },
    {
      href: '/admin/pessoas',
      label: 'Irmãos',
      icon: Users,
      allowed: any([
        'member:read',
        'user:read',
        'role:read',
        'boardTerm:read',
        'branding:read',
        'memberCentral:manage',
        'paramasonicEntity:read',
      ]),
    },
    {
      href: '/admin/acervo',
      label: 'Acervo',
      icon: Compass,
      activePaths: ['/admin/conhecimento'],
      allowed:
        any([
          'file:read',
          'libraryItem:read',
          'gallery:read',
          'archiveItem:create',
          'archiveCatalog:read',
          'knowledge:manage',
        ]) || hasPermission(ctx, 'tenant:manage'),
    },
    {
      href: '/admin/conteudo/frases',
      label: 'Portal',
      icon: Globe,
      activePaths: ['/admin/conteudo/links', '/admin/comunicacao/modelos', '/admin/cripta'],
      allowed: any(['quote:read', 'link:read', 'communication:manage', 'tenant:manage']),
    },
  ];
  const hasAdvanced = buildAdvancedGroups(ctx, role).length > 0;
  const sections: AppShellNavSection[] = [];
  if (canPublishSomething)
    sections.push({
      items: [
        {
          href: '/admin/publicar',
          content: (
            <span className="bg-accent text-primary-dark -mx-1 flex flex-1 items-center gap-3 rounded-lg px-3 py-1.5 font-semibold shadow-sm">
              <Plus size={18} strokeWidth={2} />
              <span className="flex-1">Nova publicação</span>
            </span>
          ),
        },
      ],
    });
  sections.push({
    items: areas
      .filter((a) => a.allowed && isAdminPathAllowed(role, a.href))
      .map((a) => ({
        href: a.href,
        activePaths: a.activePaths,
        content: (
          <>
            <a.icon size={18} strokeWidth={1.75} />
            <span className="flex-1">{a.label}</span>
          </>
        ),
      })),
  });
  if (hasAdvanced)
    sections.push({
      items: [
        {
          href: '/admin/avancado',
          activePaths: ['/admin/configuracoes'],
          content: (
            <>
              <Wrench size={18} strokeWidth={1.75} />
              <span className="flex-1">Sistema</span>
            </>
          ),
        },
      ],
    });
  if (role?.chave === 'super_admin')
    sections.push({
      title: 'Plataforma',
      items: [{ href: '/plataforma', content: <>Painel multi-tenant</> }],
    });
  return sections;
}
