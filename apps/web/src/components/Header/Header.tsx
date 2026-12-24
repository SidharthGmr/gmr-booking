'use client';

import { LanguageToggle } from '@/components/Header/language-toggle';
import { TickerBar } from '@/components/Header/ticker-bar';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { BRAND, NAV_LINKS } from '@/data/theme.config';
import { useGetPublicMenus } from '@/hooks/service-hooks/useMenuService';
import { dashboardPathFor } from '@/hooks/use-role-base-redirection';
import { useTranslations } from '@/i18n/locale-provider';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { cn } from '@/lib/utils';
import { MenuLocationEnum } from '@cms/types';
import { CarTaxiFront, ChevronDown, LayoutDashboard, LogIn, Menu, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/*
 * The public site's header, after the Lexend "home-8" bar: not a full-bleed strip but a
 * floating card - a rounded teal pill inset from the page edges, laid over the page rather
 * than stacked above it, so the hero's gradient runs behind and under it.
 *
 * It overlays the page (fixed), which is why every public page's first section carries the
 * top padding that keeps its content clear of the bar.
 *
 * Three states: resting (translucent, no shadow, over the hero), scrolled (deeper tint and
 * a shadow, so it reads as a layer), and hidden - it slides away on the way down the page
 * and comes back the moment you scroll up, which is the template's own behaviour.
 */

/**
 * Header navigation comes from the HEADER menus managed in /admin/menus, falling back to the
 * built-in `NAV_LINKS` until an admin creates one - a fresh install still gets a usable bar.
 */
function useHeaderLinks(): { label: string; href: string; target: string; children: { label: string; href: string; target: string }[] }[] {
  const t = useTranslations();
  const { data } = useGetPublicMenus(MenuLocationEnum.Header);
  const menus = data?.data?.data ?? [];
  const items = menus.flatMap((menu) => menu.items);

  if (items.length === 0) {
    return NAV_LINKS.map((link) => ({ label: t(`home.nav.${link.key}`), href: link.href, target: '_self', children: [] }));
  }

  return items.map((item) => ({
    label: item.label,
    href: item.href,
    target: item.target,
    children: item.children.map((child) => ({ label: child.label, href: child.href, target: child.target })),
  }));
}

/** `tel:` wants no spaces or punctuation; the displayed number keeps them. */
const telHref = (value: string) => `tel:${value.replace(/[^\d+]/g, '')}`;

/**
 * Desktop nav link: plain text, no pill. The item fills the bar's height so the active
 * marker - a short lime rule - can sit flush against the pill's top edge, the way the
 * template marks the open menu.
 */
const navLink = (active: boolean) =>
  cn(
    'relative flex h-16 items-center gap-1 px-3.5 text-[15px] transition-colors lg:h-20 lg:px-4 lg:text-base',
    active ? 'font-semibold text-white' : 'font-medium text-white/75 hover:text-brand-300'
  );

/** Quiet text action on the dark bar (call, log in, dashboard). */
const ghostAction =
  'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300';

export default function Header() {
  const t = useTranslations();
  const { currentUser, status, isAuthenticated } = useGetCurrentUser();
  const dashboardHref = dashboardPathFor(currentUser?.role ? [currentUser.role] : []);
  const navLinks = useHeaderLinks();
  const pathname = usePathname();
  // The site serves trailing-slash URLs, so '/contact-us/' must still light up '/contact-us'.
  const isActive = (href: string) => href.replace(/\/+$/, '') === pathname.replace(/\/+$/, '');

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    // The app scrolls on the <html> element itself, where window.scrollY stays 0, so the
    // position is read from the element and the listener captures on document to hear it.
    const readY = () => window.scrollY || document.documentElement.scrollTop || 0;
    lastY.current = readY();

    const onScroll = () => {
      const y = readY();
      const previous = lastY.current;
      setScrolled(y > 8);
      // Only retract once the bar has cleared its own height, and ignore the rubber-band
      // jitter at either end of the page - a bar that flickers is worse than one that stays.
      if (Math.abs(y - previous) > 6) {
        setHidden(y > previous && y > 120);
        lastY.current = y;
      }
    };

    onScroll();
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => document.removeEventListener('scroll', onScroll, { capture: true });
  }, []);

  // A signed-in rider goes straight to the booking screen; everyone else lands on the home
  // page's ride form, which collects the trip before asking anyone to sign in.
  const bookHref = isAuthenticated ? dashboardHref : '/#book';

  return (
    // The strip itself takes no clicks, so the page stays usable either side of the card.
    <header
      className={cn(
        'pointer-events-none fixed inset-x-0 top-0 z-50 transition-transform duration-300 motion-reduce:transition-none',
        hidden ? '-translate-y-[130%]' : 'translate-y-0'
      )}
    >
      {/* The offer strip runs the full width of the viewport, flush with its top edge,
          and rides with the bar: it hides and returns on the same scroll. The slimmer
          card margin below keeps the pair inside the headroom every public page already
          leaves for the fixed header. */}
      <TickerBar />

      <div className="mx-auto w-full max-w-[1320px] px-3 sm:px-4">
        {/* The card. `group/bar` lets an open dropdown keep the bar's bottom corners square
            so panel and bar read as one piece. */}
        <div
          className={cn(
            'group/bar pointer-events-auto relative mt-1.5 flex h-16 items-center gap-3 rounded-2xl px-3 ring-1 backdrop-blur-xl lg:h-20 lg:px-4',
            'transition-[background-color,box-shadow,border-color] duration-300',
            scrolled ? 'bg-ink-950/95 shadow-xl shadow-ink-950/30 ring-white/10' : 'bg-ink-900/90 shadow-md shadow-ink-950/20 ring-white/[0.08]'
          )}
        >
          {/* The bar is always dark, so only the light cut of the logo is ever shown. The mark
              alone carries the brand on phones, where the lockup would crowd the call button. */}
          <Link
            href="/"
            title={BRAND.name}
            className="flex shrink-0 items-center rounded-lg px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
          >
            {/* `unoptimized`: first-party PNGs generated at the size they are shown. */}
            <Image
              src="/logo-full-light.png"
              alt={BRAND.name}
              width={975}
              height={320}
              priority
              unoptimized
              className="hidden h-8 w-auto object-contain sm:block lg:h-9"
            />
            <Image
              src="/logo-light.png"
              alt={BRAND.name}
              width={512}
              height={512}
              priority
              unoptimized
              className="h-9 w-9 object-contain sm:hidden"
            />
          </Link>

          {/* The main nav: centred, plain text, each parent opening a panel that spans the
              card's full width. `group` + focus-within keeps it reachable by keyboard. */}
          <nav className="mx-auto hidden items-center md:flex">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              const marker = (
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-brand-400 transition-opacity duration-200 lg:inset-x-4',
                    active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  )}
                />
              );
              const caret = link.children.length > 0 && (
                <ChevronDown className="h-4 w-4 opacity-70 transition-transform duration-200 group-hover:rotate-180" aria-hidden />
              );

              return (
                <div key={link.label} className="group static">
                  {link.href.startsWith('/') ? (
                    <Link href={link.href} className={navLink(active)}>
                      {marker}
                      {link.label}
                      {caret}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      {...(link.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className={navLink(false)}
                    >
                      {marker}
                      {link.label}
                      {caret}
                    </a>
                  )}

                  {link.children.length > 0 ? (
                    // Anchored to the card (the item is `static`), so the panel is as wide as
                    // the bar - the template's mega-menu shape rather than a narrow dropdown.
                    <div
                      className={cn(
                        'invisible absolute inset-x-0 top-full z-50 pt-2 opacity-0',
                        'motion-safe:translate-y-1 motion-safe:transition-all motion-safe:duration-200',
                        'group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100',
                        'group-hover:visible group-hover:translate-y-0 group-hover:opacity-100'
                      )}
                    >
                      <div className="overflow-hidden rounded-2xl bg-ink-900 p-3 shadow-2xl shadow-ink-950/40 ring-1 ring-white/10 backdrop-blur-xl">
                        <div className={cn('grid gap-1', link.children.length > 4 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2')}>
                          {link.children.map((child) =>
                            child.href.startsWith('/') ? (
                              <Link
                                key={child.label}
                                href={child.href}
                                className="rounded-xl px-4 py-3 text-sm font-medium text-white/75 transition-colors hover:bg-white/[0.07] hover:text-brand-300"
                              >
                                {child.label}
                              </Link>
                            ) : (
                              <a
                                key={child.label}
                                href={child.href}
                                {...(child.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                className="rounded-xl px-4 py-3 text-sm font-medium text-white/75 transition-colors hover:bg-white/[0.07] hover:text-brand-300"
                              >
                                {child.label}
                              </a>
                            )
                          )}
                        </div>

                        {/* The template closes its panel with a quieter strip of shortcuts;
                            ours carries the two things a visitor on a cab site is after. */}
                        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-white/[0.04] px-4 py-3 text-sm">
                          <a href={telHref(BRAND.phone)} className="inline-flex items-center gap-2 font-semibold text-white/80 hover:text-brand-300">
                            <Phone className="h-4 w-4" />
                            {BRAND.phone}
                          </a>
                          <Link href={bookHref} className="inline-flex items-center gap-2 font-semibold text-brand-300 hover:text-brand-200">
                            <CarTaxiFront className="h-4 w-4" />
                            {t('home.nav.bookCab')}
                          </Link>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            {/* Phoning the office is a first-class way to book a cab, not a fallback. */}
            <a href={telHref(BRAND.phone)} className={cn(ghostAction, 'hidden xl:inline-flex')}>
              <Phone className="h-4 w-4" />
              {BRAND.phone}
            </a>
            <a
              href={telHref(BRAND.phone)}
              aria-label={t('home.nav.callToBook', { brand: BRAND.name })}
              className={cn(ghostAction, 'inline-flex h-10 w-10 justify-center px-0 xl:hidden')}
            >
              <Phone className="h-5 w-5" />
            </a>

            <LanguageToggle className="hidden sm:inline-flex" />

            {status === 'loading' ? (
              <span aria-hidden className="hidden h-10 w-20 animate-pulse rounded-full bg-white/[0.08] md:block" />
            ) : (
              <Link href={isAuthenticated ? dashboardHref : '/login'} className={cn(ghostAction, 'hidden md:inline-flex')}>
                {isAuthenticated ? <LayoutDashboard className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                {isAuthenticated ? t('home.nav.dashboard') : t('home.nav.logIn')}
              </Link>
            )}

            {/* The one loud control in the bar, and the only lime on it. */}
            <Link
              href={bookHref}
              className={cn(
                'hidden items-center gap-2 rounded-xl bg-brand-400 px-5 py-2.5 text-sm font-bold text-ink-950 sm:inline-flex lg:rounded-2xl lg:px-6 lg:py-3',
                'transition hover:bg-brand-300',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900'
              )}
            >
              <CarTaxiFront className="h-4 w-4" />
              {t('home.nav.bookCab')}
            </Link>

            <div className="md:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <button type="button" aria-label={t('home.nav.openMenu')} className={cn(ghostAction, 'h-10 w-10 justify-center px-0')}>
                    <Menu className="h-5 w-5" />
                  </button>
                </SheetTrigger>
                {/* The sheet is the bar unfolded: same teal surface, same lime for the one action. */}
                <SheetContent side="right" className="flex w-[300px] flex-col border-white/10 bg-ink-900 p-0 text-white">
                  <SheetTitle className="sr-only">{t('home.nav.menu')}</SheetTitle>

                  <div className="border-b border-white/10 px-5 pb-4 pt-10">
                    <Image src="/logo-full-light.png" alt={BRAND.name} width={975} height={320} unoptimized className="h-8 w-auto object-contain" />
                    <Link
                      href={bookHref}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-400 px-4 py-3 text-sm font-bold text-ink-950 transition hover:bg-brand-300"
                    >
                      <CarTaxiFront className="h-4 w-4" />
                      {t('home.nav.bookCab')}
                    </Link>
                  </div>

                  {/* Same source as the desktop bar; submenus are shown inline because a
                      hover dropdown has nothing to hover on a touch screen. */}
                  <nav className="flex-1 overflow-y-auto px-3 py-3">
                    {navLinks.map((link) => (
                      <div key={link.label}>
                        {link.href.startsWith('/') ? (
                          <Link
                            href={link.href}
                            className={cn(
                              'block rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                              isActive(link.href) ? 'bg-brand-400 text-ink-950' : 'text-white/85 hover:bg-white/[0.08] hover:text-white'
                            )}
                          >
                            {link.label}
                          </Link>
                        ) : (
                          <a
                            href={link.href}
                            {...(link.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-white/85 transition-colors hover:bg-white/[0.08] hover:text-white"
                          >
                            {link.label}
                          </a>
                        )}

                        {link.children.length > 0 ? (
                          <div className="mb-1 ml-4 border-l-2 border-brand-400/60 pl-2">
                            {link.children.map((child) =>
                              child.href.startsWith('/') ? (
                                <Link
                                  key={child.label}
                                  href={child.href}
                                  className="block rounded-lg px-3 py-2 text-sm text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white"
                                >
                                  {child.label}
                                </Link>
                              ) : (
                                <a
                                  key={child.label}
                                  href={child.href}
                                  {...(child.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                  className="block rounded-lg px-3 py-2 text-sm text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white"
                                >
                                  {child.label}
                                </a>
                              )
                            )}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </nav>

                  <div className="space-y-1 border-t border-white/10 px-3 py-4">
                    <LanguageToggle variant="sheet" />

                    <a
                      href={telHref(BRAND.phone)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <Phone className="h-4 w-4" />
                      {BRAND.phone}
                    </a>

                    {status === 'loading' ? (
                      <span aria-hidden className="block h-10 w-full animate-pulse rounded-xl bg-white/[0.08]" />
                    ) : (
                      <Link
                        href={isAuthenticated ? dashboardHref : '/login'}
                        className="flex items-center gap-2 rounded-xl bg-white/[0.07] px-3 py-2.5 text-sm font-semibold text-brand-300 transition-colors hover:bg-white/[0.12]"
                      >
                        {isAuthenticated ? <LayoutDashboard className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                        {isAuthenticated ? t('home.nav.dashboard') : t('home.nav.logIn')}
                      </Link>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
