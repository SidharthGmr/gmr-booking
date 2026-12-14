'use client';

import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/components/layout/RouteGuards';

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute roles={['CUSTOMER']}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}
