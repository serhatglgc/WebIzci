import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide w-fit whitespace-nowrap shrink-0 gap-1',
  {
    variants: {
      variant: {
        default: 'border-primary/30 bg-primary/15 text-primary',
        secondary: 'border-border bg-[var(--elevated)] text-muted-foreground',
        destructive: 'border-rose-500/30 bg-rose-500/12 text-rose-400 light:text-rose-700',
        outline: 'border-border text-muted-foreground bg-transparent',
        success: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-400 light:text-emerald-700',
        warning: 'border-amber-500/30 bg-amber-500/12 text-amber-400 light:text-amber-700',
        info: 'border-sky-500/30 bg-sky-500/12 text-sky-400 light:text-sky-700',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
