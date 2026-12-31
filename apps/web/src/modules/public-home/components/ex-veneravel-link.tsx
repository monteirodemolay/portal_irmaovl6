'use client';

import Link from '@/components/link';
import type { MouseEvent, ReactNode } from 'react';

/**
 * Ligação para a ficha de um Ex-Venerável. Na Galeria de Honra abre o
 * pop-up (`onAbrir`); fora dela, ou em nova aba, abre a página própria,
 * que tem o mesmo endereço.
 */
export function ExVeneravelLink({
  slug,
  onAbrir,
  className,
  children,
}: {
  slug: string;
  onAbrir?: (slug: string, href: string) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={`/inicio/ex-veneraveis/${slug}`}
      className={className}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (!onAbrir || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onAbrir(slug, event.currentTarget.href);
      }}
    >
      {children}
    </Link>
  );
}
