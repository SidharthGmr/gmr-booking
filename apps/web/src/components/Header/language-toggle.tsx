'use client';

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { LOCALE_LABELS, LOCALES } from '@/i18n/config';
import { useLocale } from '@/i18n/locale-provider';
import { cn } from '@/lib/utils';
import { Check, Languages } from 'lucide-react';

/**
 * The public site's language switch - the same two languages and the same stored choice as
 * the dashboard's settings menu, in a control sized for the dark header bar.
 *
 * Each language is named in itself: someone looking for Hindi scans for हिन्दी, not for the
 * word "Hindi" in a language they are trying to leave. The trigger shows the *current*
 * language rather than the one it would switch to, because a toggle that labels its own
 * destination is a coin-flip to read. In the bar the control is icon-only - the title and
 * aria-label still name it, and the open menu names each language in itself.
 */
export function LanguageToggle({ className, variant = 'bar' }: { className?: string; variant?: 'bar' | 'sheet' }) {
  const { locale, setLocale, t } = useLocale();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t('home.nav.language')}
          title={t('home.nav.language')}
          className={cn(
            'inline-flex items-center gap-2 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300',
            variant === 'bar'
              ? 'h-10 w-10 justify-center rounded-full text-white/75 hover:bg-white/[0.08] hover:text-white'
              : 'w-full rounded-xl px-3 py-2.5 text-sm text-white/85 hover:bg-white/[0.08] hover:text-white',
            className
          )}
        >
          <Languages aria-hidden className="h-4 w-4" />
          {variant === 'sheet' && LOCALE_LABELS[locale]}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="min-w-40 rounded-xl">
        {LOCALES.map((option) => (
          <DropdownMenuItem key={option} onSelect={() => setLocale(option)} className="cursor-pointer gap-2">
            {LOCALE_LABELS[option]}
            <Check className={cn('ml-auto h-3.5 w-3.5 shrink-0 text-primary', option === locale ? 'opacity-100' : 'opacity-0')} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
