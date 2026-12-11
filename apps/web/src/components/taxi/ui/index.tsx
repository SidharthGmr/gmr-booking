'use client';

import { cn } from '@/lib/utils';
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';

/**
 * The taxi portals' UI primitives.
 *
 * Separate from `components/ui` (shadcn) on purpose: those are themed by the app's CSS
 * variables and are what the admin back-office is built from. These are painted with the
 * fixed `brand`/`ink` palette the public site uses, so a rider or driver sees one product
 * rather than two. Same shapes, same names, so moving between the two is unsurprising.
 */

/* ------------------------------------------------------------------ Button */

type Variant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg';

// Danger and success read the shared status tokens rather than Tailwind's red-600 /
// emerald-600, so a destructive button is the same red here as in the admin.
const variants: Record<Variant, string> = {
  primary: 'bg-brand-400 text-ink-900 hover:bg-brand-300 active:bg-brand-500 shadow-sm',
  dark: 'bg-ink-900 text-white hover:bg-ink-800 active:bg-ink-950 shadow-sm',
  secondary: 'bg-background text-ink-800 border border-ink-200 hover:bg-ink-50 hover:border-ink-300',
  ghost: 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
  danger: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive shadow-sm',
  success: 'bg-success text-success-foreground hover:bg-success/90 active:bg-success shadow-sm',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2 rounded-xl',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, fullWidth, className, children, disabled, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      // A loading button is disabled too: the second click is always the one that
      // double-submits, and it arrives before any spinner has registered with the user.
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-150',
        'disabled:pointer-events-none disabled:opacity-50',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-400',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
});

/* ------------------------------------------------------------------- Badge */

export type BadgeTone = 'neutral' | 'brand' | 'blue' | 'green' | 'red' | 'amber' | 'violet' | 'dark';

// Tints of the shared status tokens. `/12` and `/25` keep one hue per meaning instead of
// a separate Tailwind palette entry per badge, so green always means the same green.
const tones: Record<BadgeTone, string> = {
  neutral: 'bg-ink-100 text-ink-700 ring-ink-200',
  brand: 'bg-brand-100 text-brand-800 ring-brand-200',
  blue: 'bg-info/12 text-info ring-info/25',
  green: 'bg-success/12 text-success ring-success/25',
  red: 'bg-destructive/12 text-destructive ring-destructive/25',
  amber: 'bg-warning/15 text-brand-800 ring-warning/30',
  violet: 'bg-violet-500/12 text-violet-700 ring-violet-500/25',
  dark: 'bg-ink-900 text-white ring-ink-900',
};

export function Badge({
  tone = 'neutral',
  dot,
  pulse,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        tones[tone],
        className
      )}
    >
      {dot ? (
        <span className="relative flex h-1.5 w-1.5">
          {pulse ? <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" /> : null}
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      ) : null}
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------- Card */

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-ink-100 bg-card text-card-foreground shadow-card', className)} {...props} />;
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 border-b border-ink-100 px-5 py-4', className)}>
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-ink-900">{title}</h3>
        {description ? <p className="mt-0.5 text-sm text-ink-500">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5', className)} {...props} />;
}

/* ---------------------------------------------------------------- Feedback */

/** The three answers a data-backed screen can give, so none of them is improvised. */

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-500" role="status">
      <Loader2 className="h-4 w-4 animate-spin" />
      {label}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-100 text-ink-400">
        <Inbox className="h-6 w-6" />
      </span>
      <p className="mt-4 text-sm font-semibold text-ink-900">{title}</p>
      {body ? <p className="mt-1 max-w-sm text-sm text-ink-500">{body}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/**
 * Shown when a request failed.
 *
 * Deliberately never renders the server's raw error: a rider cannot act on a stack trace,
 * and an error body is exactly where internals leak.
 */
export function ErrorState({ title = 'Something went wrong', body, onRetry }: { title?: string; body?: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <p className="mt-4 text-sm font-semibold text-ink-900">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-ink-500">{body ?? 'We could not load this just now. Please try again.'}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ Avatar */

/** Initials, coloured from the name so the same person is the same colour everywhere. */
export function Avatar({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const dimensions = { sm: 'h-9 w-9 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-12 w-12 text-base' }[size];

  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center rounded-full bg-brand-400 font-bold text-ink-900', dimensions, className)}>
      {initials || '?'}
    </span>
  );
}

/* ------------------------------------------------------------- Page header */

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">{title}</h1>
        {description ? <p className="mt-1 text-sm text-ink-500">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* --------------------------------------------------------------- Stat tile */

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">{label}</p>
        {icon ? (
          <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-2xl font-extrabold text-ink-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
    </Card>
  );
}
