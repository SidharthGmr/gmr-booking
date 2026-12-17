import '@/app/globals.css';
import config from '@/config';
import type { Metadata, Viewport } from 'next';
import { Outfit } from 'next/font/google';
import AppProviders from './app-providers';
import PWARegister from '@/components/PWARegister';

// One typeface for the whole product: Outfit. Tailwind's `fontFamily.sans` points at the
// `--font-outfit` variable set on <body>, so preflight carries it app-wide, headings included.
const outfit = Outfit({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-outfit',
});

// `manifest` is deliberately absent: app/manifest.ts is a file convention that injects its own
// <link rel="manifest">, and declaring it here as well would be overridden anyway.
export const metadata: Metadata = {
  title: config.appName,
  description: 'Book a cab, track every trip, and run the fleet from one place.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default' as const,
    title: config.appName,
  },
};

// theme_color in the manifest is baked into the Android install and never changes after that;
// this tag is the live one. The four accent themes all keep a white background, so the light
// value covers every theme except dark.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#092a55' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0b' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${outfit.variable} font-sans bg-muted !pointer-events-auto`}>
        <AppProviders>
          <PWARegister />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
