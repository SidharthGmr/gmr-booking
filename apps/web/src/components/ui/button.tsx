import { cn } from '@/lib/utils';
import { Slot, Slottable } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { LucideLoaderCircle } from 'lucide-react';
import * as React from 'react';

/**
 * The product's one button, written against the design tokens and nothing else.
 *
 * Every variant keeps its own colour on hover and only shifts tone - the old button swapped
 * primary for secondary on hover, which read as a different button under the cursor. Focus is
 * the shared brand ring. `brand` is the loud yellow CTA; `default` (ink) is for the everyday
 * primary action; `green` carries the brand's positive accent. Sizes set geometry only.
 */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold ring-offset-background transition-colors ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ' +
    'disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 active:bg-primary',
        brand: 'bg-brand text-brand-foreground shadow-sm hover:bg-brand-300 active:bg-brand-500',
        green: 'bg-green text-green-foreground shadow-sm hover:bg-green/90 active:bg-green',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        xs: 'h-8 rounded-md px-2.5 text-xs',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-xl px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

interface IconProps {
  /** A lucide component; rendered at the chosen placement, replaced by the spinner while loading. */
  icon: React.ElementType;
  iconPlacement?: 'left' | 'right';
}

interface NoIconProps {
  icon?: never;
  iconPlacement?: undefined;
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Disables the button and swaps the icon slot for a spinner; the label stays readable. */
  loading?: boolean;
}

export type ButtonIconProps = IconProps | NoIconProps;

const Button = React.forwardRef<HTMLButtonElement, ButtonProps & ButtonIconProps>(
  ({ className, variant, size, icon: Icon, iconPlacement = 'right', asChild = false, children, disabled, loading = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    const Glyph = loading ? LucideLoaderCircle : Icon;
    const placement = loading ? 'left' : iconPlacement;

    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} disabled={loading || disabled} ref={ref} {...props}>
        {Glyph && placement === 'left' && <Glyph aria-hidden className={cn(loading && 'animate-spin')} />}
        <Slottable>{children}</Slottable>
        {Glyph && placement === 'right' && <Glyph aria-hidden className={cn(loading && 'animate-spin')} />}
      </Comp>
    );
  }
);

Button.displayName = 'Button';

export { Button, buttonVariants };
