import * as React from 'react';
import { cn } from '../lib/cn';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        'bg-surface text-foreground box-border flex min-h-11 w-full min-w-0 max-w-full rounded-2xl border border-[#d8c98f] px-4 py-2 text-[15px]',
        'placeholder:text-muted',
        'focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
