import {
  BadgeCheck,
  Banknote,
  CalendarClock,
  Clock3,
  FileText,
  Fuel,
  Headphones,
  Mail,
  MapPin,
  MapPinned,
  Megaphone,
  Newspaper,
  PenLine,
  Phone,
  ReceiptText,
  Repeat,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

/* -------------------------------------------------------------------------------------- *
 * TODO - REPLACE BEFORE LAUNCH
 *
 * Every value in `BRAND` below marked `PLACEHOLDER` is invented. Nothing in the codebase
 * knows the real phone number, inbox, office address or service area, so they are written
 * as obvious placeholders rather than plausible-looking numbers a visitor might dial.
 * Replace all six and delete this block:
 *
 *   phone, whatsapp, email, address, serviceArea, operatingHours
 * -------------------------------------------------------------------------------------- */

export const BRAND = {
  name: 'Gaddiwala',
  tagline: 'Dispatch, drivers and empty returns, in one place.',
  utilityMessage: 'Built for fleet owners and drivers',

  phone: '+91 70707 02021',
  whatsapp: '+91 70707 02021',
  email: 'websidharth@gmail.com',
  address: 'Atal Path, Patna, Bihar',
  serviceArea: 'Patna, Bihar',
  // PLACEHOLDER - your real hours. See the TODO above.
  operatingHours: 'Operating hours not set',

  supportNote: 'Support available 24/7',
} as const;

/**
 * The fallback bar, used until an admin creates a menu.
 *
 * `key` is a catalogue key under `home.nav`, not a label: the built-in bar has to read in
 * Hindi too. A menu an admin creates carries its own labels and is shown as written - the
 * admin typed those, and second-guessing them would be worse than leaving them be.
 *
 * Every entry points at something that exists: the two hashes are real section ids on the
 * home page. A nav item that scrolls nowhere is worse than one that isn't there.
 */
export const NAV_LINKS = [
  { key: 'home', href: '/' },
  { key: 'howItWorks', href: '/#how-it-works' },
  { key: 'driveWithUs', href: '/#drive' },
  { key: 'contact', href: '/contact-us' },
] as const;

export const HERO = {
  badge: 'Cash rides, fixed fares',
  headline: ['Book a cab.', 'Know the fare first.'],
  body: 'Tell us where you are going and we will price the trip before you commit - the same rate card your driver is paid from. No surge roulette, no meter surprises, no haggling at the kerb.',
  // The hero's real control is the ride form; these back it up rather than compete with it.
  cta: { label: 'See fares', href: '#fares' },
  secondaryCta: { label: 'Drive with us', href: '#drive' },
} as const;

/** What the hero form asks for, kept here so the wording is editable without touching JSX. */
export const RIDE_FORM = {
  pickupLabel: 'Pick-up',
  pickupPlaceholder: 'Where should the cab come?',
  dropLabel: 'Drop-off',
  dropPlaceholder: 'Where are you going?',
  whenLabel: 'When',
  nowOption: 'Right now',
  laterOption: 'Pick a time',
  submit: 'Get my fare',
  // Said plainly, because it is what actually happens next.
  note: 'Sign in on the next step and your fare is calculated from these two points.',
} as const;

/**
 * The homepage's shape - which cards appear, in what order, and with which icon.
 *
 * Not a word of it is here. Every string the homepage renders lives in the message
 * catalogues under `home.*` (`src/i18n/messages/en.json` and `hi.json`), because the page
 * is read in English and in Hindi and copy that exists in two languages cannot have one of
 * them hard-coded in a config file. What stays here is what is the same in both: the icon,
 * the order, the link, and the numbers.
 *
 * `key` is the catalogue key, so adding a feature means adding an entry here and the same
 * key to both catalogues. The old discipline still holds: every claim is one the system
 * honours - fares are priced on the server from a stored rate card, and a driver cannot go
 * online until an administrator has approved their licence.
 */
export const LANDING = {
  hero: {
    /** Keys under `home.hero.trust`. */
    trust: ['advance', 'status', 'returns'] as const,
    primaryHref: '/sign-up',
    secondaryHref: '#empty-returns',
  },

  /** Keys under `home.features.*`, each with `title` and `body`. */
  features: [
    { key: 'booking', icon: CalendarClock },
    { key: 'status', icon: Users },
    { key: 'returns', icon: Repeat },
    { key: 'ledger', icon: Wallet },
  ] as ReadonlyArray<{ key: string; icon: LucideIcon }>,

  /** Keys under `home.steps.*`. Rendered in this order, numbered from one. */
  steps: ['fleet', 'booking', 'fill'] as const,

  drivers: {
    /** Keys under `home.drivers.points`. */
    points: [
      { key: 'schedule', icon: CalendarClock },
      { key: 'route', icon: MapPinned },
      { key: 'earnings', icon: Wallet },
    ] as ReadonlyArray<{ key: string; icon: LucideIcon }>,
    href: '/sign-up?role=driver',
  },

  finalCta: { href: '/sign-up' },
} as const;

/**
 * The empty-return board: the one thing here that is not in every dispatch tool.
 *
 * A one-way drop earns on the way out and nothing on the way back, and the fuel home comes
 * out of the same fare. This section is the pitch for fixing that - a cab already committed
 * to a route home is offered to every other operator, and whoever has a passenger going that
 * way books it.
 *
 * `samples` are illustrations, not listings, and are labelled as such wherever they render.
 * Only their numbers live here; the places, times, vehicles and operators are words, so they
 * are in the catalogues under `home.emptyReturns.samples.<key>` like everything else - a
 * Hindi reader should see गया, not Gaya.
 */
export const EMPTY_RETURNS = {
  id: 'empty-returns',

  /** Keys under `home.emptyReturns.steps.*`. */
  steps: ['oneWay', 'posts', 'books'] as const,

  /** Keys under `home.emptyReturns.points`. */
  points: [
    { key: 'fuel', icon: Fuel },
    { key: 'route', icon: Route },
    { key: 'instant', icon: Clock3 },
    { key: 'network', icon: Users },
  ] as ReadonlyArray<{ key: string; icon: LucideIcon }>,

  /** Illustrative only - see the note above. */
  samples: [
    { key: 'gaya', seats: 4, km: 104 },
    { key: 'muzaffarpur', seats: 6, km: 76 },
    { key: 'ranchi', seats: 6, km: 331 },
  ] as ReadonlyArray<{ key: string; seats: number; km: number }>,

  ctaHref: '/sign-up',
  /** Booking a leg needs an operator account, so a sample row points at sign-in. */
  bookHref: '/login',
} as const;

export const TRUST_ITEMS: ReadonlyArray<{ icon: LucideIcon; label: string }> = [
  { icon: ReceiptText, label: 'The fare is quoted before you book, not after you arrive' },
  { icon: BadgeCheck, label: 'Every driver is licence-checked before their first ride' },
  { icon: Banknote, label: 'Pay cash at the end - nothing is taken up front' },
  { icon: Star, label: 'Ratings come only from riders who took the trip' },
];

/**
 * `tone` names a token pair, not a palette colour, so the tiles follow whichever theme class
 * is on `<html>`. Written out in full because Tailwind's JIT scans for literal class names.
 */
export const PROMO_TILES = [
  {
    title: 'Long reads from the blog',
    from: 'Latest',
    badge: 'New each week',
    tone: 'bg-site-promo-1 text-site-promo-1-foreground',
  },
  {
    title: 'Guides and how-tos',
    from: 'Popular',
    badge: 'Start here',
    tone: 'bg-site-promo-2 text-site-promo-2-foreground',
  },
  {
    title: 'Behind the scenes',
    from: 'Notes',
    badge: 'Occasional',
    tone: 'bg-site-promo-3 text-site-promo-3-foreground',
  },
] as const;

/** Placeholder copy until reader feedback is wired to the API - `rating` is out of 5. */
export const TESTIMONIALS = [
  {
    quote: 'Clear writing and no filler. The guides saved me an afternoon of digging through docs.',
    name: 'Stefanie Rashford',
    role: 'Founder',
    rating: 5,
  },
  {
    quote: 'One of the few blogs I actually read end to end. Short, specific and never padded.',
    name: 'Augusta Wind',
    role: 'Web Designer',
    rating: 5,
  },
  {
    quote: 'Useful and to the point. I have sent three of these articles to my team already.',
    name: 'Reema Ghurde',
    role: 'Manager',
    rating: 4,
  },
] as const;

export const WIDE_PROMO = {
  eyebrow: 'Written, edited, published',
  title: 'Everything on this site is managed in the admin',
  body: 'Pages are built with the page editor, posts are written and filed under categories, and the public site renders whatever is published - nothing is hard-coded.',
  points: ['Pages and posts', 'Categories and tags', 'SEO metadata on every record'],
  cta: { label: 'Browse the blog', href: '/blog' },
} as const;

export const BLOG = {
  eyebrow: 'From the blog',
  title: 'Our latest posts',
  body: 'Short reads on what we are building, writing and learning.',
  cta: { label: 'All posts', href: '/blog' },
} as const;

export const BRANDS = ['EVM', 'HUAWEI', 'CONNECT', 'HACKETT', 'RIYAN', 'VERCELLI'] as const;

export const NEWSLETTER = {
  eyebrow: 'Stay in the loop',
  headline: 'New posts, straight to your inbox',
  body: 'One email when something new is published. Nothing else.',
  placeholder: 'you@example.com',
  cta: 'Subscribe',
  note: 'No spam. Unsubscribe whenever you like.',
} as const;

/**
 * The about page says only what the site actually does - pages, posts and media managed in
 * one admin. No founding dates, headcounts or reader totals, because none of those are facts
 * this codebase holds.
 */
export const ABOUT = {
  banner: {
    eyebrow: 'Who we are',
    title: 'About us',
    description: 'A site built around one idea: publishing should be the easy part.',
  },
  story: {
    eyebrow: 'Our story',
    title: 'A site you can actually keep up to date',
    paragraphs: [
      'Most sites rot because changing them is somebody else’s job. A typo waits on a deploy, a new page waits on a developer, and after a few months nobody edits anything at all. We built this the other way round: every page and every post on the public site is a record in the admin, editable by the people who write them.',
      'Posts are filed under categories and carry their own SEO metadata - title, description, canonical URL and social tags - so publishing well does not mean remembering a checklist. Drafts stay private until you deliberately publish them.',
      'The result is a small promise, kept consistently: what is in the admin is what is on the site, and changing it takes minutes rather than a release.',
    ],
  },
  pillars: [
    {
      icon: FileText,
      title: 'Pages, built visually',
      body: 'Landing pages and evergreen content are composed in the page editor and served straight to the public site.',
    },
    {
      icon: Newspaper,
      title: 'Posts and categories',
      body: 'Articles are written in the admin, filed under categories and tagged, so the blog organises itself.',
    },
    {
      icon: Search,
      title: 'SEO on every record',
      body: 'Meta titles, descriptions, canonical URLs and Open Graph tags live on the page or post itself.',
    },
    {
      icon: ShieldCheck,
      title: 'Drafts stay private',
      body: 'Nothing is public until its status says Published - an unpublished post is a 404 to everyone else.',
    },
  ],
  steps: [
    { icon: PenLine, title: 'Write it', body: 'Draft the post or build the page in the admin, with media pulled from the shared library.' },
    { icon: Sparkles, title: 'Polish the details', body: 'Set the slug, categories and metadata so the piece reads well in search and on social.' },
    { icon: Megaphone, title: 'Publish it', body: 'Flip the status to Published and it is live on the site, in the blog index and in the sitemap.' },
  ],
  contact: [
    { icon: MapPin, label: 'Visit us', key: 'address' },
    { icon: Phone, label: 'Call us', key: 'phone' },
    { icon: Mail, label: 'Email us', key: 'email' },
    { icon: Headphones, label: 'Support', key: 'supportNote' },
  ],
  cta: {
    title: 'See what we have published',
    body: 'Every article on the blog was written and published through this admin.',
    primary: { label: 'Read the blog', href: '/blog' },
    secondary: { label: 'Get in touch', href: '/contact-us' },
  },
} as const;

export const CONTACT = {
  banner: {
    eyebrow: 'Get in touch',
    title: 'Contact us',
    description: 'A question about a booking, a fare, lost property, or driving with us - write to us and a real person answers.',
  },
  form: {
    title: 'Send us a message',
    body: 'Fill this in and it lands straight at the desk. We reply to the email you give here.',
    cta: 'Send message',
    successTitle: 'Message sent',
    successBody: 'Thanks for writing in. We have your message and will reply to your email shortly.',
  },
  aside: {
    title: 'Other ways to reach us',
    body: 'Prefer to talk? The desk picks up during office hours, and email is answered every day.',
  },
} as const;

/**
 * The footer until an admin builds a FOOTER menu in /admin/menus.
 *
 * Every href points at a route that exists - the public pages, the two portals and the
 * driver sign-up. A placeholder link that goes nowhere is worse than one less column.
 */
export const FOOTER_COLUMNS = [
  {
    title: 'Book a cab',
    links: [
      { label: 'Get a fare', href: '/#book' },
      { label: 'How it works', href: '/#how-it-works' },
      { label: 'My rides', href: '/customer/rides' },
      { label: 'Contact us', href: '/contact-us' },
    ],
  },
  {
    title: 'Drive with us',
    links: [
      { label: 'Apply to drive', href: '/sign-up?role=driver' },
      { label: 'Driver portal', href: '/driver' },
      { label: 'What drivers earn', href: '/#drive' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about-us' },
      { label: 'Blog', href: '/blog' },
      { label: 'Sign in', href: '/login' },
    ],
  },
] as const;

/** The blog index sorts over post columns. */
export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first', sortBy: 'publishedAt', sortOrder: 'desc' as const },
  { value: 'oldest', label: 'Oldest first', sortBy: 'publishedAt', sortOrder: 'asc' as const },
  { value: 'title-asc', label: 'Title: A to Z', sortBy: 'title', sortOrder: 'asc' as const },
] as const;
