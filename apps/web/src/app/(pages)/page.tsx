import Landing from '@/components/home/landing';
import { BRAND, LANDING } from '@/data/theme.config';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: `${BRAND.name} - ${LANDING.hero.title}`,
  description: LANDING.hero.subtitle,
  openGraph: {
    title: `${BRAND.name} - ${LANDING.hero.title}`,
    description: LANDING.hero.subtitle,
    type: 'website',
  },
};

export default function Page() {
  return <Landing />;
}
