import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt=""
      width={36}
      height={36}
      className={cn('h-9 w-9 rounded-xl object-cover', className)}
      aria-hidden
      priority
    />
  );
}

export function Logo({ to = '/', light, className }: { to?: string; light?: boolean; className?: string }) {
  return (
    <Link href={to} className={cn('inline-flex items-center gap-2.5', className)} aria-label="Gaddiwala home">
      <LogoMark />
      <span className={cn('text-xl font-extrabold tracking-tight', light ? 'text-white' : 'text-ink-900')}>
        Gaddi<span className="text-brand-500">wala</span>
      </span>
    </Link>
  );
}
