'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { BRAND, NAV_LINKS } from '@/data/theme.config';
import { useGetPublicMenus } from '@/hooks/service-hooks/useMenuService';
import { dashboardPathFor } from '@/hooks/use-role-base-redirection';
import { MenuLocationEnum } from '@cms/types';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { ChevronDown, Heart, LayoutDashboard, LayoutGrid, LogIn, Menu, Search, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import HeaderTopBar from './HeaderTopBar';

// Search hands the reader to /blog, where the full post list lives - the homepage
// itself only shows curated strips, so there is nothing here for a query to filter.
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

export default function Header() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const { currentUser, status, isAuthenticated } = useGetCurrentUser();
  const dashboardHref = dashboardPathFor(currentUser?.role ? [currentUser.role] : []);
  const navLinks = useHeaderLinks();

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const query = searchText.trim();
    router.push(query ? `/blog?search=${encodeURIComponent(query)}` : '/blog');
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur">
        <HeaderTopBar />
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          {/* The header sits on `background`, which inverts with the theme, so the dark cut of the
            logo is swapped in there - the navy wordmark would be unreadable otherwise. The mark
            alone carries the brand on phones, where the lockup would eat the search bar. */}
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

          <form onSubmit={submitSearch} className="relative mx-auto hidden w-full max-w-xl md:block" role="search">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search products, SKUs or brands…"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              className="h-11 rounded-full border-border bg-muted/40 pl-10 pr-24"
              aria-label="Search products"
            />
            <Button type="submit" size="sm" className="absolute right-1.5 top-1/2 h-8 -translate-y-1/2 rounded-full px-4 text-xs font-semibold">
              Search
            </Button>
          </form>

          <div className="ml-auto flex items-center gap-1">
            <Link href="/login" aria-label="Wishlist">
              <Button variant="ghost" size="icon" className="rounded-full">
                <Heart className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/login" aria-label="Cart">
              <Button variant="ghost" size="icon" className="rounded-full">
                <ShoppingBag className="h-5 w-5" />
              </Button>
            </Link>
            {status === 'loading' ? (
              <span aria-hidden className="ml-1 hidden h-10 w-32 animate-pulse rounded-full bg-muted sm:block" />
            ) : (
              <Link href={isAuthenticated ? dashboardHref : '/login'} className="hidden sm:block">
                <Button className="ml-1 gap-1.5 rounded-full font-semibold">
                  {isAuthenticated && <LayoutDashboard className="h-4 w-4" />}
                  {isAuthenticated ? 'Dashboard' : 'Get started'}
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
                  <form onSubmit={submitSearch} className="relative mt-8" role="search">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search products…"
                      value={searchText}
                      onChange={(event) => setSearchText(event.target.value)}
                      className="h-10 rounded-full pl-9"
                      aria-label="Search products"
                    />
                  </form>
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

                  <div className="mt-4 border-t border-border pt-4">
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

        <div className="hidden border-t border-border md:block">
          <nav className="mx-auto flex h-11 max-w-7xl items-center gap-6 px-4 text-sm sm:px-6 lg:px-8">
            <a
              href="#categories"
              className="flex items-center gap-2 rounded-md bg-primary/10 px-3 py-1.5 font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              <LayoutGrid className="h-4 w-4" />
              Shop by category
            </a>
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
                  <div className="invisible absolute left-0 top-full z-50 min-w-48 rounded-xl border border-border bg-background p-1.5 opacity-0 shadow-lg transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    {link.children.map((child) =>
                      child.href.startsWith('/') ? (
                        <Link key={child.label} href={child.href} className="block rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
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
        </div>
      </header>
    </>
  );
}
