import { PortalShell } from '@/components/taxi/portal-shell';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Driver portal',
  robots: { index: false, follow: false },
};

export default function DriverLayout({ children }: { children: ReactNode }) {
  return <PortalShell nav="driver">{children}</PortalShell>;
}
