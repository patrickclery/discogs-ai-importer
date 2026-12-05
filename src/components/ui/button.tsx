import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type * as React from 'react';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md border-2 border-transparent text-sm font-extrabold tracking-[0.06em] whitespace-nowrap uppercase transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        destructive:
          'border-primary bg-transparent text-primary hover:bg-primary hover:text-primary-foreground',
        outline:
          'border-input bg-transparent text-foreground hover:border-title hover:text-title',
        secondary:
          'border-title bg-transparent text-title hover:bg-title hover:text-ink',
        ghost: 'text-foreground hover:bg-accent hover:text-accent-foreground',
        link: 'border-0 font-normal tracking-normal text-title normal-case underline decoration-2 decoration-primary underline-offset-4 hover:decoration-[3px]',
      },
      size: {
        default: 'h-10 px-4 sm:px-6',
        xs: "h-6 gap-1 px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 px-4',
        lg: 'h-12 px-4 sm:px-6',
        icon: 'h-10 w-10',
        'icon-xs': "size-6 [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': 'size-12',
      },
    },
    compoundVariants: [{ variant: 'link', class: 'h-auto px-0 sm:px-0' }],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
