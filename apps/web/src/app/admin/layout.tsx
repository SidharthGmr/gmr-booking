'use client';

import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/components/layout/RouteGuards';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute roles={['ADMIN']}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}
