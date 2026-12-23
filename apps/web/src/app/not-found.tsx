import NotFoundScreen from '@/components/common/not-found';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Page Not Found - ${config.appName}`,
  // The root layout streams its shell before notFound() resolves, so these responses go out
  // as 200 (a soft 404). noindex keeps crawlers from indexing them regardless.
  robots: { index: false, follow: false },
};

/**
 * Kept as a server component purely for the metadata above - `robots` cannot be exported
 * from a client file, and a 404 that crawlers index is worse than an ugly one. Everything
 * visible lives in NotFoundScreen, which needs the client to read the chosen language.
 */
export default function NotFound() {
  return <NotFoundScreen />;
}
