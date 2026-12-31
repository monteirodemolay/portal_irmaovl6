import * as React from 'react';
import { cn } from '../lib/cn';

export interface FilterBarItem {
  value: string;
  label: string;
  href: string;
}

export interface FilterBarProps {
  items: FilterBarItem[];
  activeValue?: string;
  ariaLabel: string;
  className?: string;
  linkComponent?: React.ComponentType<{
    href: string;
    className?: string;
    children: React.ReactNode;
  }>;
}

/**
 * Barra de chips de filtro por tipo — extraída de `/acervo` (Estágio 1) para
 * reuso em `/acervo/pesquisar` e `/acervo/descobrir`. Cada item já traz seu
 * próprio `href` (a página decide a query string); o componente só cuida da
 * apresentação e do estado ativo.
 */
export function FilterBar({
  items,
  activeValue,
  ariaLabel,
  className,
  linkComponent: Link = ({ href, className: linkClassName, children }) => (
    <a href={href} className={linkClassName}>
      {children}
    </a>
  ),
}: FilterBarProps) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)} aria-label={ariaLabel}>
      {items.map((item) => (
        <Link
          key={item.value}
          href={item.href}
          className={cn(
            'focus-visible:ring-accent inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
            activeValue === item.value
              ? 'border-primary bg-primary text-white'
              : 'text-primary border-[#d8c98f] hover:bg-[#f7f1df]',
          )}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
