import * as React from 'react';
import { cn } from '../lib/cn';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2 rounded-3xl border border-dashed border-[#d8c98f] bg-[#f7f1df] px-5 py-10 text-center',
        className,
      )}
    >
      {icon && (
        <span className="bg-accent/15 text-primary ring-accent/30 mb-1 flex h-12 w-12 items-center justify-center rounded-full ring-1">
          {icon}
        </span>
      )}
      <p className="font-display text-xl font-bold leading-tight">{title}</p>
      {description && (
        <p className="text-muted max-w-md text-[15px] leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
