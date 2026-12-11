import {
  BadgeCheck,
  Banknote,
  Clock3,
  FileText,
  Headphones,
  Mail,
  MapPin,
  MapPinned,
  Megaphone,
  Newspaper,
  PenLine,
  Phone,
  ReceiptText,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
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
  name: 'JahG Taxi',
  tagline: 'A cab, a fixed fare, and a driver who is actually on the road.',
  utilityMessage: 'Cabs booked in under a minute',

  // PLACEHOLDER - not a real number. See the TODO above.
  phone: '+91 00000 00000',
  // PLACEHOLDER - not a real number. See the TODO above.
  whatsapp: '+91 00000 00000',
  // PLACEHOLDER - not a real inbox. See the TODO above.
  email: 'hello@example-not-set.test',
  // PLACEHOLDER - not a real address. See the TODO above.
  address: 'Office address not set',
  // PLACEHOLDER - the cities you actually serve. See the TODO above.
  serviceArea: 'Service area not set',
  // PLACEHOLDER - your real hours. See the TODO above.
  operatingHours: 'Operating hours not set',

  supportNote: 'Support available 24/7',
} as const;

/**
 * The fallback bar, used until an admin creates a menu.
 *
 * Every entry points at something that exists: the two hashes are real section ids on the
 * home page. A nav item that scrolls nowhere is worse than one that isn't there.
 */
export const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Drive with us', href: '/#drive' },
  { label: 'Contact', href: '/contact-us' },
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
 * Four claims, and the system makes every one of them true:
 * fares are server-priced from a stored rate card, drivers cannot go online until an
 * administrator approves their licence, payment is recorded only on a completed ride, and
 * every rating comes from a rider who actually took that trip.
 */
/**
 * The public landing page, section by section.
 *
 * Every claim here is one the system actually honours: fares are priced on the server from a
 * stored rate card, a driver cannot go online until an administrator has approved their
 * licence, the status list is the real lifecycle, and ratings can only be left by the rider
 * who took that trip. Nothing on this page is a number the database does not hold.
 */
export const LANDING = {
  hero: {
    eyebrow: 'Now booking across the city',
    title: 'Your ride, right on time.',
    subtitle:
      'Book a verified driver in seconds, see your fare before you go, and follow every step of the trip - from pickup to drop-off.',
    primaryCta: 'Book a ride',
    secondaryCta: `Drive with ${'JahG Taxi'}`,
    trust: ['Upfront fares', 'Verified drivers', 'Pay in cash'],
  },

  features: [
    {
      icon: ReceiptText,
      title: 'Know the fare first',
      body: 'Pick your route and see the estimated fare instantly - a simple base fare plus a per-km rate. No surprises at drop-off.',
    },
    {
      icon: ShieldCheck,
      title: 'Verified drivers only',
      body: "Every driver's licence and vehicle is checked by our team before they can accept a single ride.",
    },
    {
      icon: Clock3,
      title: 'Follow every step',
      body: 'Requested, accepted, arrived, on trip, completed - your ride status updates live while you wait.',
    },
    {
      icon: Star,
      title: 'Rate every ride',
      body: 'Your star rating and feedback keep quality high and help great drivers stand out.',
    },
  ] as ReadonlyArray<{ icon: LucideIcon; title: string; body: string }>,

  steps: [
    { title: 'Set your route', body: 'Search an address or tap the map to drop your pickup and destination pins.' },
    { title: 'Confirm the fare', body: 'Review distance, time and the fare breakdown, then request your ride.' },
    { title: 'Ride and rate', body: 'The first nearby driver to accept is on the way. Pay in cash and rate your trip.' },
  ],

  drivers: {
    eyebrow: 'For drivers',
    title: 'Drive on your schedule',
    body: 'Go online when it suits you, accept the rides you want, and track your earnings and ratings in one place.',
    points: [
      { icon: BadgeCheck, label: 'Choose your own hours' },
      { icon: MapPinned, label: 'See pickup and destination before accepting' },
      { icon: Wallet, label: 'Daily earnings at a glance' },
    ] as ReadonlyArray<{ icon: LucideIcon; label: string }>,
    cta: 'Apply to drive',
  },

  finalCta: {
    title: 'Ready when you are.',
    body: 'Create a free account and book your first ride in under a minute.',
    cta: 'Create free account',
  },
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
    { icon: FileText, title: 'Pages, built visually', body: 'Landing pages and evergreen content are composed in the page editor and served straight to the public site.' },
    { icon: Newspaper, title: 'Posts and categories', body: 'Articles are written in the admin, filed under categories and tagged, so the blog organises itself.' },
    { icon: Search, title: 'SEO on every record', body: 'Meta titles, descriptions, canonical URLs and Open Graph tags live on the page or post itself.' },
    { icon: ShieldCheck, title: 'Drafts stay private', body: 'Nothing is public until its status says Published - an unpublished post is a 404 to everyone else.' },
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
    description: 'A question about something we published, or an idea for a piece - write to us and a real person answers.',
  },
  form: {
    title: 'Send us a message',
    body: 'Fill this in and it lands straight in the site admin. We reply to the email you give here.',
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
