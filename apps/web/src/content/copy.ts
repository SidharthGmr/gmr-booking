/**
 * Product copy lives here so tone stays consistent and content can be edited
 * without touching layout code. Voice: calm, clear, confident — never pushy.
 */
export const brand = {
  name: 'Gaddiwala',
  tagline: 'Rides you can count on',
  supportEmail: 'support@swiftcab.dev',
};

export const landing = {
  hero: {
    eyebrow: 'Now booking across the city',
    title: 'Your ride, right on time.',
    subtitle:
      'Book a verified driver in seconds, see your fare before you go, and follow every step of the trip — from pickup to drop-off.',
    primaryCta: 'Book a ride',
    secondaryCta: 'Drive with Gaddiwala',
    trust: ['Upfront fares', 'Verified drivers', 'Pay in cash'],
  },
  features: [
    {
      title: 'Know the fare first',
      body: 'Pick your route and see the estimated fare instantly — a simple base fare plus a per-km rate. No surprises at drop-off.',
    },
    {
      title: 'Verified drivers only',
      body: 'Every driver’s licence and vehicle is checked by our team before they can accept a single ride.',
    },
    {
      title: 'Follow every step',
      body: 'Requested, accepted, arrived, on trip, completed — your ride status updates live while you wait.',
    },
    {
      title: 'Rate every ride',
      body: 'Your star rating and feedback keep quality high and help great drivers stand out.',
    },
  ],
  steps: [
    { title: 'Set your route', body: 'Search an address or tap the map to drop your pickup and destination pins.' },
    { title: 'Confirm the fare', body: 'Review distance, time and the fare breakdown, then request your ride.' },
    { title: 'Ride and rate', body: 'The first nearby driver to accept is on the way. Pay in cash and rate your trip.' },
  ],
  drivers: {
    title: 'Drive on your schedule',
    body: 'Go online when it suits you, accept the rides you want, and track your earnings and ratings in one place.',
    points: ['Choose your own hours', 'See pickup and destination before accepting', 'Daily earnings at a glance'],
    cta: 'Apply to drive',
  },
  finalCta: {
    title: 'Ready when you are.',
    body: 'Create a free account and book your first ride in under a minute.',
  },
};

export const emptyStates = {
  rides: {
    title: 'No rides yet',
    body: 'When you book a ride it will appear here with its full details and receipt.',
  },
  requests: {
    title: 'Waiting for ride requests',
    body: 'New requests near you appear here automatically. Keep this page open.',
  },
  offline: {
    title: 'You are offline',
    body: 'Go online to start receiving ride requests.',
  },
};
