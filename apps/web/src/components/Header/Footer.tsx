import { BRAND } from '@/data/theme.config';
import { FooterColumn } from '@/lib/footer-columns';
import { Headphones, Mail, MapPin, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

interface FooterProps {
  /**
   * Columns from the FOOTER menus, fetched by the layout via `getFooterColumns()`. The fetch
   * is not done here because an async component cannot be used as JSX under React 18's types.
   */
  columns: FooterColumn[];
}

export default function Footer({ columns }: FooterProps) {
  const rendered = columns;

  return (
    <footer id="footer" className="bg-storefront-surface text-storefront-surface-foreground">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-5">
          {/* The brand block reads as one unit: mark, then what it does, then where to find it.
              The light cut of the logo is used because the navy half of the standard one would
              disappear into this surface. */}
          <div className="col-span-2">
            <Link
              href="/"
              title={BRAND.name}
              className="inline-block rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-storefront-accent focus-visible:ring-offset-2 focus-visible:ring-offset-storefront-surface"
            >
              <Image src="/logo-full-light.svg" alt={BRAND.name} width={286} height={110} priority={false} unoptimized className="h-11 w-auto object-contain sm:h-12" />
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-storefront-surface-muted">{BRAND.tagline}</p>
            <address className="mt-5 space-y-2.5 border-t border-storefront-surface-border pt-5 text-sm not-italic text-storefront-surface-muted">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0" />
                {BRAND.address}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" />
                {BRAND.phone}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                {BRAND.email}
              </p>
            </address>
          </div>

          {rendered.map((column) => (
            <div key={column.title} className="space-y-3">
              <h4 className="text-sm font-semibold text-storefront-surface-heading">{column.title}</h4>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    {link.href.startsWith('/') ? (
                      <Link href={link.href} className="text-sm text-storefront-surface-muted transition-colors hover:text-storefront-surface-heading">
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        {...(link.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="text-sm text-storefront-surface-muted transition-colors hover:text-storefront-surface-heading"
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

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-storefront-surface-border pt-6 text-sm text-storefront-surface-muted sm:flex-row">
          <p>
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Headphones className="h-4 w-4" />
            <span className="text-xs">{BRAND.supportNote}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
