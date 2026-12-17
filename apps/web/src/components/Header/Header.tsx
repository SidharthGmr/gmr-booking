'use client';

import { Button } from '@/components/ui/button';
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
 * The public site's header: the yellow signature line, then one glass
 * bar - logo, the menu-driven nav as pills, and the three actions a visitor came for
 * (call, book, sign in). It firms up with a shadow once the page scrolls, so the bar reads
 * as floating over content rather than part of it.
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

const navPill = (active: boolean) =>
  cn(
    'flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
    active ? 'bg-ink-900 text-white dark:bg-brand-400 dark:text-ink-950' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
  );

export default function Header() {
  const { currentUser, status, isAuthenticated } = useGetCurrentUser();
  const dashboardHref = dashboardPathFor(currentUser?.role ? [currentUser.role] : []);
  const navLinks = useHeaderLinks();
  const pathname = usePathname();

  // The bar floats over the page; once anything has scrolled under it, it earns a shadow.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // A signed-in rider goes straight to the booking screen; everyone else lands on the home
  // page's ride form, which collects the trip before asking anyone to sign in.
  const bookHref = isAuthenticated ? dashboardHref : '/#book';

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b border-border/60 backdrop-blur-xl transition-[background-color,box-shadow] duration-300',
        scrolled ? 'bg-background/95 shadow-md shadow-ink-950/5' : 'bg-background/80'
      )}
    >
      {/* The taxi signature: one thin line of the brand yellow across the very top. */}
      <div aria-hidden className="h-0.5 w-full bg-gradient-to-r from-brand-400 via-brand-500 to-brand-400" />

      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        {/* The header sits on `background`, which inverts with the theme, so the dark cut of the
            logo is swapped in there. The mark alone carries the brand on phones, where the
            lockup would crowd the call button. */}
        <Link href="/" className="flex shrink-0 items-center" title={BRAND.name}>
          {/* `unoptimized`: first-party PNGs generated at the size they are shown. */}
          <Image
            src="/logo-full.png"
            alt={BRAND.name}
            width={975}
            height={320}
            priority
            unoptimized
            className="hidden h-9 w-auto object-contain sm:block dark:sm:hidden"
          />
          <Image
            src="/logo-full-light.png"
            alt={BRAND.name}
            width={975}
            height={320}
            priority
            unoptimized
            className="hidden h-9 w-auto object-contain dark:sm:block"
          />
          <Image src="/logo.png" alt={BRAND.name} width={512} height={512} priority unoptimized className="h-9 w-9 object-contain sm:hidden dark:hidden" />
          <Image
            src="/logo-light.png"
            alt={BRAND.name}
            width={512}
            height={512}
            priority
            unoptimized
            className="hidden h-9 w-9 object-contain dark:block dark:sm:hidden"
          />
        </Link>

        {/* The main nav: short, inline, each link a pill so the hover state has a shape.
            A link with children renders a hover dropdown; `group` + focus-within keeps it
            reachable by keyboard as well as pointer. */}
        <nav className="mx-auto hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const active = link.href === pathname;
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
                    <div className="overflow-hidden rounded-2xl border border-border bg-popover p-1.5 shadow-xl shadow-ink-950/10">
                      {/* The dropdown wears the same yellow signature as the header itself. */}
                      <div aria-hidden className="mb-1 h-0.5 rounded-full bg-gradient-to-r from-brand-400 to-brand-500" />
                      {link.children.map((child) =>
                        child.href.startsWith('/') ? (
                          <Link
                            key={child.label}
                            href={child.href}
                            className="block rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            {child.label}
                          </Link>
                        ) : (
                          <a
                            key={child.label}
                            href={child.href}
                            {...(child.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            className="block rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
          <a href={telHref(BRAND.phone)} className="hidden lg:block">
            <Button variant="ghost" className="gap-2 rounded-full font-semibold">
              <Phone className="h-4 w-4" />
              {BRAND.phone}
            </Button>
          </a>
          <a href={telHref(BRAND.phone)} aria-label={`Call ${BRAND.name} to book`} className="lg:hidden">
            <Button variant="ghost" size="icon" className="rounded-full">
              <Phone className="h-5 w-5" />
            </Button>
          </a>

          {/* The one loud control in the bar: taxi yellow, black text. */}
          <Link
            href={bookHref}
            className={cn(
              'hidden items-center gap-1.5 rounded-full bg-site-accent px-5 py-2.5 text-sm font-bold text-site-accent-foreground sm:inline-flex',
              'shadow-sm shadow-brand-500/30 transition-all hover:shadow-md hover:shadow-brand-500/40 hover:brightness-95',
              'motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
            )}
          >
            <CarTaxiFront className="h-4 w-4" />
            Book a cab
          </Link>

          {status === 'loading' ? (
            <span aria-hidden className="ml-1 hidden h-10 w-24 animate-pulse rounded-full bg-muted md:block" />
          ) : (
            <Link href={isAuthenticated ? dashboardHref : '/login'} className="hidden md:block">
              <Button variant="ghost" className="ml-1 gap-1.5 rounded-full font-semibold">
                {isAuthenticated ? <LayoutDashboard className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                {isAuthenticated ? 'Dashboard' : 'Log in'}
              </Button>
            </Link>
          )}

          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="flex w-[300px] flex-col p-0">
                <SheetTitle className="sr-only">Menu</SheetTitle>

                {/* The sheet opens on the brand, then the one action that matters. */}
                <div className="border-b border-border px-5 pb-4 pt-10">
                  <Image src="/logo-full.png" alt={BRAND.name} width={975} height={320} unoptimized className="h-8 w-auto object-contain dark:hidden" />
                  <Image
                    src="/logo-full-light.png"
                    alt={BRAND.name}
                    width={975}
                    height={320}
                    unoptimized
                    className="hidden h-8 w-auto object-contain dark:block"
                  />
                  <Link
                    href={bookHref}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-site-accent px-4 py-3 text-sm font-bold text-site-accent-foreground transition hover:brightness-95"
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
                        <Link href={link.href} className="block rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-muted">
                          {link.label}
                        </Link>
                      ) : (
                        <a
                          href={link.href}
                          {...(link.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                          className="block rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-muted"
                        >
                          {link.label}
                        </a>
                      )}

                      {link.children.length > 0 ? (
                        <div className="mb-1 ml-4 border-l-2 border-brand-400/60 pl-2">
                          {link.children.map((child) =>
                            child.href.startsWith('/') ? (
                              <Link key={child.label} href={child.href} className="block rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted">
                                {child.label}
                              </Link>
                            ) : (
                              <a
                                key={child.label}
                                href={child.href}
                                {...(child.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                className="block rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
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

                <div className="space-y-1 border-t border-border px-3 py-4">
                  <a href={telHref(BRAND.phone)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted">
                    <Phone className="h-4 w-4" />
                    {BRAND.phone}
                  </a>

                  {status === 'loading' ? (
                    <span aria-hidden className="block h-10 w-full animate-pulse rounded-xl bg-muted" />
                  ) : (
                    <Link
                      href={isAuthenticated ? dashboardHref : '/login'}
                      className="flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2.5 text-sm font-semibold text-primary hover:bg-primary/15"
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
