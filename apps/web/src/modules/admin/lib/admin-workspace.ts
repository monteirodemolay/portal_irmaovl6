import { hasPermission, type AuthContext, type Role } from '@vl6/domain';
import type { PermissionKey } from '@vl6/shared';
import { isAdminPathAllowed } from '@/lib/auth/is-admin-tier';
import {
  ADMIN_ADVANCED_SECTIONS,
  ADMIN_AREA_ORDER,
  ADMIN_AREAS,
  ADMIN_TOOLS,
  PUBLICAR_HREF,
  adminAreaHref,
  type AdminAdvancedSection,
  type AdminTool,
  type AdminWorkspaceArea,
} from './admin-tool-directory';

export interface AdminLink {
  href: string;
  label: string;
  description?: string;
}

/** Lista vazia de permissões = qualquer sessão administrativa. */
export function canAccessAdminHref(
  href: string,
  permissions: PermissionKey[],
  ctx: AuthContext,
  role: Role | null,
): boolean {
  if (!isAdminPathAllowed(role, href)) return false;
  return permissions.length === 0 || permissions.some((p) => hasPermission(ctx, p));
}

export function canUseAdminTool(tool: AdminTool, ctx: AuthContext, role: Role | null): boolean {
  return canAccessAdminHref(tool.href, tool.permissions, ctx, role);
}

function toLink(tool: AdminTool): AdminLink {
  return { href: tool.href, label: tool.label, description: tool.description };
}

export interface GestaoAreaPage {
  key: AdminWorkspaceArea;
  title: string;
  description: string;
  href: string;
  /** Telas principais da área (até cinco). */
  principais: AdminLink[];
  /** Demais telas de rotina. */
  mais: AdminLink[];
  /** Uso eventual: migrações, conferências, lixeiras, diagnóstico, ensaios e sistema. */
  eventual: { section: AdminAdvancedSection; items: AdminLink[] }[];
  /** Total de telas liberadas para a sessão nesta área. */
  total: number;
}

/** Página de uma área da Gestão VL6, filtrada pela sessão. */
export function buildGestaoArea(
  area: AdminWorkspaceArea,
  ctx: AuthContext,
  role: Role | null,
): GestaoAreaPage {
  const tools = ADMIN_TOOLS.filter(
    (tool) => tool.area === area && canUseAdminTool(tool, ctx, role),
  );
  const rotina = tools.filter((tool) => tool.tier === 'rotina');
  const avancado = tools.filter((tool) => tool.tier === 'avancado');
  return {
    key: area,
    title: ADMIN_AREAS[area].title,
    description: ADMIN_AREAS[area].description,
    href: adminAreaHref(area),
    principais: rotina.filter((tool) => tool.destaque).map(toLink),
    mais: rotina.filter((tool) => !tool.destaque && !tool.entry).map(toLink),
    eventual: ADMIN_ADVANCED_SECTIONS.map((section) => ({
      section,
      items: avancado.filter((tool) => tool.section === section).map(toLink),
    })).filter((group) => group.items.length > 0),
    total: tools.length,
  };
}

/**
 * Vê o botão Publicar quem usa a lista de Publicações ou registra
 * acontecimento. A porta e cada tela seguem conferindo a permissão.
 */
export function podeAbrirPublicar(ctx: AuthContext, role: Role | null): boolean {
  return ADMIN_TOOLS.some(
    (tool) =>
      (tool.href === '/admin/publicacoes' || tool.href === `${PUBLICAR_HREF}/registrar`) &&
      canUseAdminTool(tool, ctx, role),
  );
}

/** Áreas com ao menos uma tela liberada para a sessão, na ordem do menu. */
export function buildGestaoAreas(ctx: AuthContext, role: Role | null): GestaoAreaPage[] {
  return ADMIN_AREA_ORDER.map((area) => buildGestaoArea(area, ctx, role)).filter(
    (area) => area.total > 0,
  );
}

/**
 * Tela do registro que corresponde a um endereço (o prefixo mais longo),
 * usada no caminho "Gestão VL6 › Área › Tela" do topo de cada tela.
 */
export function findAdminToolForPath(pathname: string): AdminTool | null {
  let best: AdminTool | null = null;
  for (const tool of ADMIN_TOOLS) {
    if (pathname === tool.href || pathname.startsWith(`${tool.href}/`)) {
      if (!best || tool.href.length > best.href.length) best = tool;
    }
  }
  return best;
}
