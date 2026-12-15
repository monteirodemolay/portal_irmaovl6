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
    <div className={cn('border-accent/35 bg-accent/5 flex flex-col items-center gap-2 rounded-3xl border border-dashed px-5 py-10 text-center', className)}>
      {icon && (
        <span className="bg-accent/15 text-primary ring-accent/30 mb-1 flex h-12 w-12 items-center justify-center rounded-full ring-1">
          {icon}
        </span>
      )}
      <p className="font-display text-base font-semibold leading-snug">{title}</p>
      {description && <p className="text-muted max-w-md text-sm leading-relaxed">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
