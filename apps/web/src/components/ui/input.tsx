import * as React from 'react';
import { cn } from '@/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full min-w-0 rounded-lg border border-border bg-input px-3 py-1.5 text-sm text-foreground transition-all duration-150 outline-none placeholder:text-muted-foreground/70 disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:border-primary/70 focus-visible:ring-2 focus-visible:ring-primary/25',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
