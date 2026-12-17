import type { PermissionKey } from '@vl6/shared';
import { hasPermission, type AuthContext, type Role } from '@vl6/domain';
import { BookOpen, Compass, Globe, LayoutDashboard, Megaphone, Plus, Users, Wrench } from '@vl6/ui';
import { buildAdvancedGroups, buildAreaNavigation } from '@/modules/admin/lib/admin-workspace';
import type { AdminWorkspaceArea } from '@/modules/admin/lib/admin-tool-directory';
import { PUBLISH_TYPES } from '@/modules/admin/lib/publish-types';
import { isAdminPathAllowed, isAdminTier } from '@/lib/auth/is-admin-tier';
import type { AppShellNavSection, AppShellSubItem } from './app-shell';

/**
 * Menu do painel: cinco entradas fixas (Publicar, Irmãos, Acervo, Portal, Sistema)
 * mais o botão "Publicar agora" (assistente guiado; "Nova publicação" continua acessível). A navegação não concede permissões: cada destino
 * mantém seu gate no servidor, e o menu só esconde o que o perfil não pode usar.
 */
export function buildAdminNavSections(ctx: AuthContext, role: Role | null): AppShellNavSection[] {
  if (!isAdminTier(role)) return [];
  const any = (permissions: PermissionKey[]) => permissions.some((p) => hasPermission(ctx, p));
  const canPublishSomething = any(PUBLISH_TYPES.map((type) => type.permission));
  const canPublishPalavra = hasPermission(ctx, 'news:create');
  const areas = [
    { href: '/admin', label: 'Início', icon: LayoutDashboard, allowed: true },
    {
      href: '/admin/publicacoes',
      area: 'publicar' as AdminWorkspaceArea,
      label: 'Publicar',
      icon: Megaphone,
      activePaths: [
        '/admin/publicar',
        '/admin/conteudo/avisos',
        '/admin/conteudo/aviso-topo',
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
      area: 'pessoas' as AdminWorkspaceArea,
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
      area: 'acervo' as AdminWorkspaceArea,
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
      area: 'portal' as AdminWorkspaceArea,
      label: 'Portal',
      icon: Globe,
      activePaths: ['/admin/conteudo/links', '/admin/comunicacao/modelos', '/admin/cripta'],
      allowed: any(['quote:read', 'link:read', 'communication:manage', 'tenant:manage']),
    },
  ];
  /** Telas da área no menu: abas de rotina em destaque, o resto em "Mais". */
  const subItems = (area: AdminWorkspaceArea): AppShellSubItem[] => {
    const nav = buildAreaNavigation(area, ctx, role);
    return [
      ...nav.tabs.map((link) => ({ href: link.href, label: link.label, exact: link.exact })),
      ...nav.more.map((link) => ({
        href: link.href,
        label: link.label,
        exact: link.exact,
        secondary: true,
      })),
    ];
  };
  const hasAdvanced = buildAdvancedGroups(ctx, role).length > 0;
  const sections: AppShellNavSection[] = [];
  if (canPublishSomething)
    sections.push({
      items: [
        {
          href: '/admin/publicar/agora',
          content: (
            <span className="bg-accent text-primary-dark -mx-1 flex min-h-11 flex-1 items-center gap-3 rounded-xl px-3 py-2 font-semibold shadow-sm">
              <Plus size={18} strokeWidth={2} />
              <span className="flex-1">Publicar agora</span>
            </span>
          ),
        },
        ...(canPublishPalavra
          ? [
              {
                href: '/palavra-do-veneravel/publicar',
                content: (
                  <>
                    <BookOpen size={18} strokeWidth={1.75} />
                    <span className="flex-1">Publicar a Palavra do Venerável</span>
                  </>
                ),
              },
            ]
          : []),
      ],
    });
  sections.push({
    items: areas
      .filter((a) => a.allowed && isAdminPathAllowed(role, a.href))
      .map((a) => {
        const children = a.area ? subItems(a.area) : undefined;
        return {
          href: a.href,
          children,
          activePaths: [...(a.activePaths ?? []), ...(children?.map((child) => child.href) ?? [])],
          content: (
            <>
              <a.icon size={18} strokeWidth={1.75} />
              <span className="flex-1">{a.label}</span>
            </>
          ),
        };
      }),
  });
  if (hasAdvanced)
    sections.push({
      items: [
        {
          href: '/admin/avancado',
          children: subItems('sistema'),
          activePaths: ['/admin/configuracoes', ...subItems('sistema').map((child) => child.href)],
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
