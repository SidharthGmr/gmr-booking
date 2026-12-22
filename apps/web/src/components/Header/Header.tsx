'use client';

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { BRAND, NAV_LINKS } from '@/data/theme.config';
import { useGetPublicMenus } from '@/hooks/service-hooks/useMenuService';
import { dashboardPathFor } from '@/hooks/use-role-base-redirection';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { cn } from '@/lib/utils';
import { MenuLocationEnum } from '@cms/types';
import { CarTaxiFront, ChevronDown, LayoutDashboard, LogIn, Menu, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/*
 * The public site's header: one dark-teal bar that fuses with the hero on the home page and
 * reads as site chrome everywhere else - the footer wears the same teal, so the page is framed
 * top and bottom by the brand surface. The nav sits in the middle as quiet pills, the lime
 * carries exactly two things: the page you are on, and the one action the bar exists for.
 * It firms up with a deeper tint and a shadow once the page scrolls under it.
 */

/**
 * Header navigation comes from the HEADER menus managed in /admin/menus, falling back to the
 * built-in `NAV_LINKS` until an admin creates one - a fresh install still gets a usable bar.
 */
function useHeaderLinks(): { label: string; href: string; target: string; children: { label: string; href: string; target: string }[] }[] {
  const { data } = useGetPublicMenus(MenuLocationEnum.Header);
  const menus = data?.data?.data ?? [];
  const items = menus.flatMap((menu) => menu.items);

  if (items.length === 0) {
    return NAV_LINKS.map((link) => ({ label: link.label, href: link.href, target: '_self', children: [] }));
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

/** Desktop nav pill. Active wears the lime - "you are here" is the accent's one meaning. */
const navPill = (active: boolean) =>
  cn(
    'flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
    active ? 'bg-brand-400 font-semibold text-ink-950' : 'text-white/65 hover:bg-white/[0.08] hover:text-white'
  );

/** Quiet text action on the dark bar (call, log in, dashboard). */
const ghostAction =
  'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white/70 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300';

export default function Header() {
  const { currentUser, status, isAuthenticated } = useGetCurrentUser();
  const dashboardHref = dashboardPathFor(currentUser?.role ? [currentUser.role] : []);
  const navLinks = useHeaderLinks();
  const pathname = usePathname();
  // The site serves trailing-slash URLs, so '/contact-us/' must still light up '/contact-us'.
  const isActive = (href: string) => href.replace(/\/+$/, '') === pathname.replace(/\/+$/, '');

  // The bar floats over the page; once anything has scrolled under it, it deepens and
  // earns a shadow so it reads as a layer rather than part of the hero.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    // The app scrolls on the <html> element itself, where window.scrollY stays 0, so the
    // position is read from the element and the listener captures on document to hear it.
    const onScroll = () => setScrolled((window.scrollY || document.documentElement.scrollTop) > 8);
    onScroll();
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => document.removeEventListener('scroll', onScroll, { capture: true });
  }, []);

  // A signed-in rider goes straight to the booking screen; everyone else lands on the home
  // page's ride form, which collects the trip before asking anyone to sign in.
  const bookHref = isAuthenticated ? dashboardHref : '/#book';

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300',
        scrolled ? 'border-white/10 bg-ink-950/90 shadow-lg shadow-ink-950/40' : 'border-white/[0.06] bg-ink-900/95'
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        {/* The bar is always dark, so only the light cut of the logo is ever shown. The mark
            alone carries the brand on phones, where the lockup would crowd the call button. */}
        <Link
          href="/"
          title={BRAND.name}
          className="flex shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
        >
          {/* `unoptimized`: first-party PNGs generated at the size they are shown. */}
          <Image
            src="/logo-full-light.png"
            alt={BRAND.name}
            width={975}
            height={320}
            priority
            unoptimized
            className="hidden h-9 w-auto object-contain sm:block"
          />
          <Image src="/logo-light.png" alt={BRAND.name} width={512} height={512} priority unoptimized className="h-9 w-9 object-contain sm:hidden" />
        </Link>

        {/* The main nav: short, inline, each link a pill so the hover state has a shape.
            A link with children renders a hover dropdown; `group` + focus-within keeps it
            reachable by keyboard as well as pointer. */}
        <nav className="mx-auto hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const active = isActive(link.href);
            const caret = link.children.length > 0 && (
              <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-180" aria-hidden />
            );
            return (
              <div key={link.label} className="group relative">
                {link.href.startsWith('/') ? (
                  <Link href={link.href} className={navPill(active)}>
                    {link.label}
                    {caret}
                  </Link>
                ) : (
                  <a
                    href={link.href}
                    {...(link.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className={navPill(false)}
                  >
                    {link.label}
                    {caret}
                  </a>
                )}

                {link.children.length > 0 ? (
                  <div
                    className={cn(
                      'invisible absolute left-0 top-full z-50 min-w-52 pt-2 opacity-0',
                      'motion-safe:translate-y-1 motion-safe:transition-all motion-safe:duration-200',
                      'group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100',
                      'group-hover:visible group-hover:translate-y-0 group-hover:opacity-100'
                    )}
                  >
                    {/* The dropdown is the bar's own surface lifted off it: same teal, lime signature. */}
                    <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-900/95 p-1.5 shadow-xl shadow-ink-950/50 backdrop-blur-xl">
                      <div aria-hidden className="mb-1 h-0.5 rounded-full bg-gradient-to-r from-brand-400 to-brand-500/40" />
                      {link.children.map((child) =>
                        child.href.startsWith('/') ? (
                          <Link
                            key={child.label}
                            href={child.href}
                            className="block rounded-xl px-3 py-2 text-sm text-white/65 transition-colors hover:bg-white/[0.08] hover:text-white"
                          >
                            {child.label}
                          </Link>
                        ) : (
                          <a
                            key={child.label}
                            href={child.href}
                            {...(child.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            className="block rounded-xl px-3 py-2 text-sm text-white/65 transition-colors hover:bg-white/[0.08] hover:text-white"
                          >
                            {child.label}
                          </a>
                        )
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          {/* Phoning the office is a first-class way to book a cab, not a fallback. */}
          <a href={telHref(BRAND.phone)} className={cn(ghostAction, 'hidden lg:inline-flex')}>
            <Phone className="h-4 w-4" />
            {BRAND.phone}
          </a>
          <a
            href={telHref(BRAND.phone)}
            aria-label={`Call ${BRAND.name} to book`}
            className={cn(ghostAction, 'inline-flex h-10 w-10 justify-center px-0 lg:hidden')}
          >
            <Phone className="h-5 w-5" />
          </a>

          {status === 'loading' ? (
            <span aria-hidden className="hidden h-10 w-24 animate-pulse rounded-full bg-white/[0.08] md:block" />
          ) : (
            <Link href={isAuthenticated ? dashboardHref : '/login'} className={cn(ghostAction, 'hidden md:inline-flex')}>
              {isAuthenticated ? <LayoutDashboard className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
              {isAuthenticated ? 'Dashboard' : 'Log in'}
            </Link>
          )}

          {/* The one loud control in the bar: the lime, with the teal ink on it. */}
          <Link
            href={bookHref}
            className={cn(
              'hidden items-center gap-1.5 rounded-full bg-brand-400 px-5 py-2.5 text-sm font-bold text-ink-950 sm:inline-flex',
              'shadow-md shadow-brand-400/20 transition hover:bg-brand-300 hover:shadow-lg hover:shadow-brand-400/30',
              'motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900'
            )}
          >
            <CarTaxiFront className="h-4 w-4" />
            Book a cab
          </Link>

          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <button type="button" aria-label="Open menu" className={cn(ghostAction, 'h-10 w-10 justify-center px-0')}>
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>
              {/* The sheet is the bar unfolded: same teal surface, same lime for the one action. */}
              <SheetContent side="right" className="flex w-[300px] flex-col border-white/10 bg-ink-900 p-0 text-white">
                <SheetTitle className="sr-only">Menu</SheetTitle>

                <div className="border-b border-white/10 px-5 pb-4 pt-10">
                  <Image src="/logo-full-light.png" alt={BRAND.name} width={975} height={320} unoptimized className="h-8 w-auto object-contain" />
                  <Link
                    href={bookHref}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-400 px-4 py-3 text-sm font-bold text-ink-950 transition hover:bg-brand-300"
                  >
                    <CarTaxiFront className="h-4 w-4" />
                    Book a cab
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
                      {isAuthenticated ? 'Dashboard' : 'Log in / Sign up'}
                    </Link>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
