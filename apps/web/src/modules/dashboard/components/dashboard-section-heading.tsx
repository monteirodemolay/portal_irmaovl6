import type { ComponentType, ReactNode } from 'react';
import Link from '@/components/link';

export function DashboardSectionHeading({
  icon: Icon,
  title,
  href,
  hrefLabel = 'Ver todos',
  action,
}: {
  icon?: ComponentType<{ size?: number; strokeWidth?: number }>;
  title: string;
  href?: string;
  hrefLabel?: string;
  /** Alternativa a `href`/`hrefLabel` pra quando o "Ver todos" precisa de um trigger client (ex.: abrir um drawer) em vez de navegar. */
  action?: ReactNode;
}) {
  return (
    <div className="flex w-full items-center gap-3">
      {Icon && (
        <span className="bg-accent/15 text-accent ring-accent/25 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1">
          <Icon size={16} strokeWidth={1.75} />
        </span>
      )}
      {/* `min-w-0 truncate` (em vez de `shrink-0`) — em telas estreitas com
          título longo (ex.: "Acontece na Verdadeira Luz"), o título cede
          espaço e ganha reticências antes do link de ação, que precisa
          ficar sempre inteiro (nunca cortado no meio, ver docs §13). */}
      <h2 className="font-display min-w-0 shrink truncate text-2xl font-semibold leading-tight">
        {title}
      </h2>
      <div className="bg-accent/30 h-px min-w-[12px] flex-1" />
      {action}
      {!action && href && (
        <Link href={href} className="text-accent shrink-0 text-xs font-medium hover:underline">
          {hrefLabel}
        </Link>
      )}
    </div>
  );
}
