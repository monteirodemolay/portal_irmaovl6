export interface BreadcrumbSource {
  href: string;
  label: string;
  exact?: boolean;
}

export interface Breadcrumb {
  label: string;
  href?: string;
}

const LAST_SEGMENT_LABELS: Record<string, string> = {
  novo: 'Novo',
  mais: 'Mais opções',
  nova: 'Nova',
  editar: 'Editar',
  historico: 'Histórico',
  relatorio: 'Relatório',
  comentarios: 'Comentários',
  revisao: 'Revisão',
  demonstracao: 'Demonstração',
  laboratorio: 'Laboratório',
};

function matches(pathname: string, item: BreadcrumbSource): boolean {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/**
 * Caminho "Área › Tela › Ação" para o cabeçalho. A tela é a mais específica que
 * casa com a URL; depois dela só entra uma etapa (Novo, Editar, Detalhes), para
 * o caminho nunca ficar maior que três níveis.
 */
export function buildBreadcrumbs(
  areaTitle: string,
  areaHref: string,
  items: readonly BreadcrumbSource[],
  pathname: string,
): Breadcrumb[] {
  const trail: Breadcrumb[] = [{ label: areaTitle, href: areaHref }];
  const current = items
    .filter((item) => matches(pathname, item))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (!current) return trail.map((c, i) => (i === trail.length - 1 ? { label: c.label } : c));
  trail.push({ label: current.label, href: current.href });
  const rest = pathname.slice(current.href.length).split('/').filter(Boolean);
  if (rest.length > 0) {
    const last = rest[rest.length - 1]!;
    trail.push({ label: LAST_SEGMENT_LABELS[last] ?? 'Detalhes' });
  } else {
    delete trail[trail.length - 1]!.href;
  }
  return trail;
}
