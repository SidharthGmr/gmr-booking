import { PortalShell } from '@/components/taxi/portal-shell';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Your rides',
  // The rider's own pages: nothing here should ever reach a search index.
  robots: { index: false, follow: false },
};

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <PortalShell nav="customer">{children}</PortalShell>;
}
