import Landing from '@/components/home/landing';
import { BRAND } from '@/data/theme.config';
import en from '@/i18n/messages/en.json';
import type { Metadata } from 'next';

/**
 * Metadata is built on the server, before anyone's language preference is known - it lives in
 * the browser, and a crawler has none - so it is read straight from the English catalogue,
 * which is also the default the page first renders in. A Hindi reader switching language
 * changes the page, not the tab title; keeping those in step would mean putting the locale
 * in the URL, which is a bigger change than this page is asking for.
 */
const title = `${BRAND.name} - ${en.home.hero.titleHead}${en.home.hero.titleRest}`;

export const metadata: Metadata = {
  title,
  description: en.home.hero.subtitle,
  openGraph: {
    title,
    description: en.home.hero.subtitle,
    type: 'website',
  },
};

export default function Page() {
  return <Landing />;
}
