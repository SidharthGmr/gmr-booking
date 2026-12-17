import { BRAND } from '@/data/theme.config';
import { FooterColumn } from '@/lib/footer-columns';
import { CarTaxiFront, Clock3, Headphones, Mail, MapPin, MapPinned, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

interface FooterProps {
  /**
   * Columns from the FOOTER menus, fetched by the layout via `getFooterColumns()`. The fetch
   * is not done here because an async component cannot be used as JSX under React 18's types.
   */
  columns: FooterColumn[];
}

/** `tel:` wants no spaces or punctuation; the displayed number keeps them. */
const telHref = (value: string) => `tel:${value.replace(/[^\d+]/g, '')}`;

export default function Footer({ columns }: FooterProps) {
  return (
    <footer id="footer" className="bg-site-surface text-site-surface-foreground">
      {/* The last chance to book, for a reader who scrolled past the form without using it. */}
      <div className="border-b border-site-surface-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:px-6 md:flex-row lg:px-8">
          <div>
            <p className="text-lg font-bold text-site-surface-heading">Need a cab now?</p>
            <p className="mt-1 text-sm text-site-surface-muted">Get the fare before you book, or call the office and we will arrange it.</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/#book"
              className="inline-flex items-center gap-2 rounded-full bg-site-accent px-5 py-2.5 text-sm font-bold text-site-accent-foreground transition-opacity hover:opacity-90"
            >
              <CarTaxiFront className="h-4 w-4" />
              Book a cab
            </Link>
            <a
              href={telHref(BRAND.phone)}
              className="inline-flex items-center gap-2 rounded-full border border-site-surface-border px-5 py-2.5 text-sm font-semibold text-site-surface-heading transition-colors hover:bg-white/5"
            >
              <Phone className="h-4 w-4" />
              {BRAND.phone}
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-5">
          {/* The brand block reads as one unit: mark, then what it does, then where to find it.
              The light cut of the logo is used because the navy half of the standard one would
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
            <address className="mt-5 space-y-2.5 border-t border-site-surface-border pt-5 text-sm not-italic text-site-surface-muted">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0" />
                {BRAND.address}
              </p>
              {/* Where we drive and when - the two questions a caller asks before the fare. */}
              <p className="flex items-center gap-2">
                <MapPinned className="h-4 w-4 shrink-0" />
                {BRAND.serviceArea}
              </p>
              <p className="flex items-center gap-2">
                <Clock3 className="h-4 w-4 shrink-0" />
                {BRAND.operatingHours}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" />
                <a href={telHref(BRAND.phone)} className="transition-colors hover:text-site-surface-heading">
                  {BRAND.phone}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <a href={`mailto:${BRAND.email}`} className="transition-colors hover:text-site-surface-heading">
                  {BRAND.email}
                </a>
              </p>
            </address>
          </div>

          {columns.map((column) => (
            <div key={column.title} className="space-y-3">
              <h4 className="text-sm font-semibold text-site-surface-heading">{column.title}</h4>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    {link.href.startsWith('/') || link.href.startsWith('#') ? (
                      <Link href={link.href} className="text-sm text-site-surface-muted transition-colors hover:text-site-surface-heading">
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        {...(link.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="text-sm text-site-surface-muted transition-colors hover:text-site-surface-heading"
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

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-site-surface-border pt-6 text-sm text-site-surface-muted sm:flex-row">
          <p>
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            <Headphones className="h-4 w-4" />
            <span className="text-xs">{BRAND.supportNote}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
