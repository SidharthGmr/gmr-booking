'use client';

import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/components/layout/RouteGuards';

export default function DriverLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute roles={['DRIVER']}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}
