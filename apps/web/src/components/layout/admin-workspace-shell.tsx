'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { buildBreadcrumbs, type BreadcrumbSource } from '@/modules/admin/lib/breadcrumbs';

/**
 * Casca das áreas administrativas. Não há barra de abas: as telas da área ficam
 * no menu lateral, e aqui só aparece o caminho (Área › Tela › Ação), clicável,
 * para o Irmão saber onde está e voltar com um toque.
 */
export function AdminWorkspaceShell({
  title,
  homeHref,
  items,
  children,
}: {
  title: string;
  homeHref: string;
  /** Todas as telas da área (rotina), usadas só para montar o caminho. */
  items: BreadcrumbSource[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const trail = buildBreadcrumbs(title, homeHref, items, pathname);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <nav aria-label="Você está em" className="print:hidden">
        <ol className="text-muted flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
          {trail.map((crumb, index) => {
            const last = index === trail.length - 1;
            return (
              <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
                {index > 0 && <span aria-hidden="true">›</span>}
                {crumb.href && !last ? (
                  <Link
                    href={crumb.href}
                    className="hover:text-foreground focus-visible:ring-accent rounded underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    aria-current={last ? 'page' : undefined}
                    className={last ? 'text-foreground font-semibold' : undefined}
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
