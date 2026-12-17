import ContactForm from '@/components/site/contact-form';
import config from '@/config';
import { BRAND, CONTACT } from '@/data/theme.config';
import { CarTaxiFront, Clock3, Headphones, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: `Contact us - ${config.appName}`,
  description: CONTACT.banner.description,
};

/** `tel:` wants no spaces or punctuation; the displayed number keeps them. */
const telHref = (value: string) => `tel:${value.replace(/[^\d+]/g, '')}`;
/** wa.me wants digits only, country code included, no plus. */
const waHref = (value: string) => `https://wa.me/${value.replace(/\D/g, '')}`;

/*
 * The contact page: a black brand band, the four ways to reach the office as cards that
 * overlap it, then the form beside a quiet rail. Server component throughout - only the
 * form itself (its own client component) ships JavaScript.
 */

const WAYS = [
  { icon: Phone, label: 'Call us', value: BRAND.phone, href: telHref(BRAND.phone), hint: 'Fastest way to book' },
  { icon: MessageCircle, label: 'WhatsApp', value: BRAND.whatsapp, href: waHref(BRAND.whatsapp), hint: 'Message us any time' },
  { icon: Mail, label: 'Email us', value: BRAND.email, href: `mailto:${BRAND.email}`, hint: 'Answered every day' },
  { icon: MapPin, label: 'Visit us', value: BRAND.address, href: null, hint: BRAND.serviceArea },
] as const;

export default function ContactUsPage() {
  return (
    <main>
      {/* The brand band: black, a yellow overline, glow blobs and a watermark headset. */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-ink-900 via-ink-800 to-ink-950 pb-24 pt-14 text-white sm:pt-20">
        <span aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-400/15 blur-3xl" />
        <span aria-hidden className="pointer-events-none absolute -right-16 bottom-0 h-56 w-56 rounded-full bg-brand-400/10 blur-3xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-10 right-8 text-white/[0.05]">
          <Headphones className="h-56 w-56" strokeWidth={1} />
        </span>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-300">{CONTACT.banner.eyebrow}</p>
          <h1 className="mt-2 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">{CONTACT.banner.title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">{CONTACT.banner.description}</p>
        </div>
      </section>

      {/* The four ways in, overlapping the band so the page reads as one piece. */}
      <section className="relative z-10 mx-auto -mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WAYS.map(({ icon: Icon, label, value, href, hint }) => {
            const body = (
              <>
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-brand-300">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{label}</span>
                  <span className="block break-words text-sm font-bold text-foreground">{value}</span>
                  <span className="block text-xs text-muted-foreground">{hint}</span>
                </span>
              </>
            );
            const card =
              'flex items-start gap-3.5 rounded-2xl border border-border/70 bg-card p-5 shadow-card transition ' +
              'before:absolute before:inset-x-0 before:top-0 before:h-1 before:rounded-t-2xl before:bg-gradient-to-r before:from-brand-400 before:to-brand-500 relative overflow-hidden';
            return href ? (
              <a
                key={label}
                href={href}
                {...(href.startsWith('https') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className={`${card} motion-safe:hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
              >
                {body}
              </a>
            ) : (
              <div key={label} className={card}>
                {body}
              </div>
            );
          })}
        </div>
      </section>

      {/* The form carries the page; the rail beside it answers "when will someone pick up". */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
          <ContactForm />

          <aside className="space-y-4">
            <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-sm sm:p-7">
              <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">{CONTACT.aside.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{CONTACT.aside.body}</p>

              <ul className="mt-5 space-y-4 text-sm">
                <li className="flex items-start gap-3">
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                    <Clock3 className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Hours</span>
                    <span className="block font-medium text-foreground">{BRAND.operatingHours}</span>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                    <Headphones className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Support</span>
                    <span className="block font-medium text-foreground">{BRAND.supportNote}</span>
                  </span>
                </li>
              </ul>
            </div>

            {/* The question most "contact" visits are really asking. */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink-900 via-ink-800 to-ink-950 p-6 text-white sm:p-7">
              <span aria-hidden className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-brand-400/20 blur-2xl" />
              <h3 className="text-sm font-bold">Just need a cab?</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/70">
                Skip the inbox - get the fare on the spot and book it in under a minute.
              </p>
              <Link
                href="/#book"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-site-accent px-5 py-2.5 text-sm font-bold text-site-accent-foreground transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
              >
                <CarTaxiFront className="h-4 w-4" />
                Book a cab
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
