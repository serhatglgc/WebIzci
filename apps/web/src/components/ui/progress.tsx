import * as React from 'react';
import { cn } from '@/lib/utils';

function Progress({
  className,
  value = 0,
  indeterminate = false,
  ...props
}: React.ComponentProps<'div'> & { value?: number; indeterminate?: boolean }) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={indeterminate ? undefined : Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-border/80', className)}
      {...props}
    >
      {indeterminate ? (
        <div className="animate-indeterminate h-full w-1/3 rounded-full bg-gradient-to-r from-primary via-accent to-primary" />
      ) : (
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500 ease-out"
          style={{ width: `${clamped}%` }}
        />
      )}
    </div>
  );
}

export { Progress };
