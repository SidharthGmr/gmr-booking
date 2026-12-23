import FooterRoad from '@/components/Header/footer-road';
import { BRAND } from '@/data/theme.config';
import { FooterColumn } from '@/lib/footer-columns';
import { CarTaxiFront, Clock3, Headphones, Mail, MapPin, MapPinned, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

/*
 * The public site's footer: the taxi checker strip, a yellow "last chance to book" card
 * floating over the black canvas, the brand block with every way to reach the office, the
 * CMS-managed link columns, and the legal line. Stays a server component - nothing here
 * needs state, so none of it ships as client JS.
 */

interface FooterProps {
  /**
   * Columns from the FOOTER menus, fetched by the layout via `getFooterColumns()`. The fetch
   * is not done here because an async component cannot be used as JSX under React 18's types.
   */
  columns: FooterColumn[];
}

/** `tel:` wants no spaces or punctuation; the displayed number keeps them. */
const telHref = (value: string) => `tel:${value.replace(/[^\d+]/g, '')}`;

/** One contact row: the icon in a soft chip, the value beside it. */
function ContactRow({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="mb-0 flex items-center gap-3">
      <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-brand-300 ring-1 ring-inset ring-white/10">
        {icon}
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}

export default function Footer({ columns }: FooterProps) {
  return (
    <footer id="footer" className="relative bg-site-surface text-site-surface-foreground">
      {/* The checker strip, with the scroll-driven cab. Sits outside the clipped area so the
          cab can ride on top of the strip instead of being cut off at the footer's edge. */}
      <FooterRoad />

      {/* Ambient brand light and a watermark cab, both decoration only - clipped here, in
          their own layer, so the footer itself no longer hides the cab above the strip. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 top-2 overflow-hidden">
        <div className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-brand-400/10 blur-3xl" />
        <div className="absolute -bottom-10 -right-8 text-white/[0.04]">
          <CarTaxiFront className="h-64 w-64" strokeWidth={1} />
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* The last chance to book, for a reader who scrolled past the form without using it. */}
        <div className="relative mt-10 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-300 via-brand-400 to-brand-500 px-6 py-8 text-ink-950 shadow-lift sm:px-10">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-white/25 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-8 right-10 hidden text-ink-950/10 sm:block">
            <CarTaxiFront className="h-28 w-28" strokeWidth={1.2} />
          </div>
          <div className="relative flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div>
              <p className="mb-0 text-xs font-bold uppercase tracking-[0.18em] text-ink-900/70">Ready when you are</p>
              <p className="mb-0 mt-1 text-2xl font-extrabold tracking-tight">Need a cab now?</p>
              <p className="mb-0 mt-1 max-w-md text-sm text-ink-900/80">Get the fare before you book, or call the office and we will arrange it.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/#book"
                className="inline-flex items-center gap-2 rounded-full bg-ink-950 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-ink-900 motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-950 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-400"
              >
                <CarTaxiFront className="h-4 w-4" />
                Book a cab
              </Link>
              <a
                href={telHref(BRAND.phone)}
                className="inline-flex items-center gap-2 rounded-full border-2 border-ink-950/30 px-6 py-[10px] text-sm font-bold transition hover:border-ink-950 hover:bg-ink-950/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-950 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-400"
              >
                <Phone className="h-4 w-4" />
                {BRAND.phone}
              </a>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-14 md:grid-cols-4 lg:grid-cols-5">
          {/* The brand block reads as one unit: mark, what it does, then every way to reach it.
              The light cut of the logo is used because the dark half of the standard one would
              disappear into this surface. */}
          <div className="col-span-2">
            <Link
              href="/"
              title={BRAND.name}
              className="inline-block rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-site-accent focus-visible:ring-offset-2 focus-visible:ring-offset-site-surface"
            >
              <Image
                src="/logo-full-light.png"
                alt={BRAND.name}
                width={975}
                height={320}
                priority={false}
                unoptimized
                className="h-11 w-auto object-contain sm:h-12"
              />
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-site-surface-muted">{BRAND.tagline}</p>

            <address className="mt-6 space-y-3 text-sm not-italic text-site-surface-muted">
              <ContactRow icon={<MapPin className="h-4 w-4" />}>{BRAND.address}</ContactRow>
              {/* Where we drive and when - the two questions a caller asks before the fare. */}
              <ContactRow icon={<MapPinned className="h-4 w-4" />}>{BRAND.serviceArea}</ContactRow>
              <ContactRow icon={<Clock3 className="h-4 w-4" />}>{BRAND.operatingHours}</ContactRow>
              <ContactRow icon={<Phone className="h-4 w-4" />}>
                <a href={telHref(BRAND.phone)} className="text-inherit transition-colors hover:text-site-surface-heading">
                  {BRAND.phone}
                </a>
              </ContactRow>
              <ContactRow icon={<Mail className="h-4 w-4" />}>
                <a href={`mailto:${BRAND.email}`} className="break-all text-inherit transition-colors hover:text-site-surface-heading">
                  {BRAND.email}
                </a>
              </ContactRow>
            </address>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-brand-300">{column.title}</h4>
              <ul className="space-y-2.5">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    {link.href.startsWith('/') || link.href.startsWith('#') ? (
                      <Link
                        href={link.href}
                        className="inline-block text-sm text-site-surface-muted transition hover:text-site-surface-heading motion-safe:hover:translate-x-0.5"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        {...(link.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="inline-block text-sm text-site-surface-muted transition hover:text-site-surface-heading motion-safe:hover:translate-x-0.5"
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-site-surface-border py-6 text-sm text-site-surface-muted sm:flex-row">
          <p className="mb-0">
            © {new Date().getFullYear()} <span className="font-semibold text-site-surface-heading">{BRAND.name}</span>. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand-400" />
            <Headphones className="h-4 w-4" />
            <span className="text-xs">{BRAND.supportNote}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
