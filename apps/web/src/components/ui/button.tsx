import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl font-display font-bold transition-[transform,background-color,box-shadow,border-color,color] duration-150 ease-[var(--ease-ui)] focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 enabled:active:scale-[0.96] cursor-pointer select-none',
  {
    variants: {
      variant: {
        default: 'tile-coral-solid tile-tactile hover:brightness-[1.03]',
        ocean: 'tile-ocean-solid tile-tactile hover:brightness-[1.03]',
        honey: 'tile-honey-solid tile-tactile hover:brightness-[1.02]',
        bamboo: 'tile-bamboo-solid tile-tactile hover:brightness-[1.03]',
        secondary:
          'bg-secondary text-secondary-foreground border border-border shadow-craft-sm hover:bg-accent',
        outline:
          'bg-card text-foreground border border-border shadow-craft-sm hover:bg-muted',
        ghost: 'text-foreground hover:bg-muted',
        destructive: 'bg-destructive text-destructive-foreground shadow-craft-sm hover:brightness-105',
      },
      size: {
        default: 'min-h-12 px-5 py-2.5 text-base',
        sm: 'min-h-11 px-4 py-2 text-sm rounded-xl',
        lg: 'min-h-14 px-7 py-3.5 text-lg rounded-2xl',
        kid: 'min-h-16 px-8 py-4 text-xl rounded-3xl',
        icon: 'min-h-12 min-w-12 p-0 rounded-2xl',
        kidIcon: 'min-h-14 min-w-14 p-0 rounded-2xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = 'Button';
