import { CheckCircle2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Logo } from '@/components/common/Logo';

export function AuthLayout({
  title,
  subtitle,
  children,
  aside,
}: {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  aside: { title: string; points: string[] };
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-4 py-8 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-bold tracking-tight text-ink-900">{title}</h1>
          <p className="mt-2 text-sm text-ink-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-ink-900 lg:block">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="absolute -bottom-32 left-10 h-96 w-96 rounded-full bg-brand-400/10 blur-3xl" />
        <div className="relative flex h-full flex-col justify-center px-16 text-white">
          <h2 className="max-w-md text-4xl font-bold leading-tight tracking-tight">{aside.title}</h2>
          <ul className="mt-8 space-y-4">
            {aside.points.map((p) => (
              <li key={p} className="flex items-center gap-3 text-ink-200">
                <CheckCircle2 className="h-5 w-5 text-brand-400" /> {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
