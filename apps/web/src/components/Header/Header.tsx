'use client';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { BRAND, NAV_LINKS } from '@/data/theme.config';
import { useGetPublicMenus } from '@/hooks/service-hooks/useMenuService';
import { dashboardPathFor } from '@/hooks/use-role-base-redirection';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { MenuLocationEnum } from '@cms/types';
import { CarTaxiFront, ChevronDown, LayoutDashboard, LogIn, Menu, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import HeaderTopBar from './HeaderTopBar';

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

export default function Header() {
  const { currentUser, status, isAuthenticated } = useGetCurrentUser();
  const dashboardHref = dashboardPathFor(currentUser?.role ? [currentUser.role] : []);
  const navLinks = useHeaderLinks();

  // A signed-in rider goes straight to the booking screen; everyone else lands on the home
  // page's ride form, which collects the trip before asking anyone to sign in.
  const bookHref = isAuthenticated ? dashboardHref : '/#book';

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur">
      <HeaderTopBar />

      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        {/* The header sits on `background`, which inverts with the theme, so the dark cut of the
            logo is swapped in there - the navy wordmark would be unreadable otherwise. The mark
            alone carries the brand on phones, where the lockup would crowd the call button. */}
        <Link href="/" className="flex shrink-0 items-center" title={BRAND.name}>
          {/* `unoptimized`: the logos are first-party SVGs, already a few hundred bytes.
              Routing them through /_next/image would need `dangerouslyAllowSVG` turned on
              globally, which is a far bigger door to open than skipping the optimiser here. */}
          <Image
            src="/logo-full.svg"
            alt={BRAND.name}
            width={286}
            height={110}
            priority
            unoptimized
            className="hidden h-9 w-auto object-contain sm:block dark:sm:hidden"
          />
          <Image
            src="/logo-full-light.svg"
            alt={BRAND.name}
            width={286}
            height={110}
            priority
            unoptimized
            className="hidden h-9 w-auto object-contain dark:sm:block"
          />
          <Image src="/logo.svg" alt={BRAND.name} width={64} height={64} priority unoptimized className="h-9 w-9 object-contain sm:hidden dark:hidden" />
          <Image
            src="/logo-light.svg"
            alt={BRAND.name}
            width={64}
            height={64}
            priority
            unoptimized
            className="hidden h-9 w-9 object-contain dark:block dark:sm:hidden"
          />
        </Link>

        {/* The main bar on desktop. A cab company's navigation is short, so it sits inline
            rather than under a second strip the way a catalogue would need. */}
        <nav className="mx-auto hidden items-center gap-6 text-sm md:flex">
          {navLinks.map((link) => (
            // A link with children renders as a hover dropdown; `group` + focus-within keeps
            // it reachable by keyboard as well as pointer.
            <div key={link.label} className="group relative">
              {link.href.startsWith('/') ? (
                <Link href={link.href} className="flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground">
                  {link.label}
                  {link.children.length > 0 ? <ChevronDown className="h-3.5 w-3.5" aria-hidden /> : null}
                </Link>
              ) : (
                <a
                  href={link.href}
                  {...(link.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                  {link.children.length > 0 ? <ChevronDown className="h-3.5 w-3.5" aria-hidden /> : null}
                </a>
              )}

              {link.children.length > 0 ? (
                <div className="invisible absolute left-0 top-full z-50 min-w-48 rounded-xl border border-border bg-background p-1.5 opacity-0 shadow-lg transition-all group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  {link.children.map((child) =>
                    child.href.startsWith('/') ? (
                      <Link
                        key={child.label}
                        href={child.href}
                        className="block rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        {child.label}
                      </Link>
                    ) : (
                      <a
                        key={child.label}
                        href={child.href}
                        {...(child.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="block rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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

        <div className="ml-auto flex items-center gap-1">
          {/* Phoning the office is a first-class way to book a cab, not a fallback, so the
              number is a control in the bar rather than a line of text in the footer. */}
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

          <Link href={bookHref} className="hidden sm:block">
            <Button className="ml-1 gap-1.5 rounded-full font-semibold">
              <CarTaxiFront className="h-4 w-4" />
              Book a cab
            </Button>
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
              <SheetContent side="right" className="w-[280px]">
                <SheetTitle className="sr-only">Menu</SheetTitle>

                <Link href={bookHref} className="mt-8 block">
                  <Button className="w-full gap-2 rounded-lg font-semibold">
                    <CarTaxiFront className="h-4 w-4" />
                    Book a cab
                  </Button>
                </Link>

                {/* Same source as the desktop bar; submenus are shown inline because a
                    hover dropdown has nothing to hover on a touch screen. */}
                <nav className="mt-4 flex flex-col gap-1">
                  {navLinks.map((link) => (
                    <div key={link.label}>
                      {link.href.startsWith('/') ? (
                        <Link href={link.href} className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted">
                          {link.label}
                        </Link>
                      ) : (
                        <a
                          href={link.href}
                          {...(link.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                          className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted"
                        >
                          {link.label}
                        </a>
                      )}

                      {link.children.map((child) =>
                        child.href.startsWith('/') ? (
                          <Link key={child.label} href={child.href} className="block rounded-lg py-2 pl-7 pr-3 text-sm text-muted-foreground hover:bg-muted">
                            {child.label}
                          </Link>
                        ) : (
                          <a
                            key={child.label}
                            href={child.href}
                            {...(child.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            className="block rounded-lg py-2 pl-7 pr-3 text-sm text-muted-foreground hover:bg-muted"
                          >
                            {child.label}
                          </a>
                        )
                      )}
                    </div>
                  ))}
                </nav>

                <div className="mt-4 space-y-1 border-t border-border pt-4">
                  <a href={telHref(BRAND.phone)} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted">
                    <Phone className="h-4 w-4" />
                    {BRAND.phone}
                  </a>

                  {status === 'loading' ? (
                    <span aria-hidden className="block h-10 w-full animate-pulse rounded-lg bg-muted" />
                  ) : (
                    <Link
                      href={isAuthenticated ? dashboardHref : '/login'}
                      className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2.5 text-sm font-semibold text-primary hover:bg-primary/15"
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
