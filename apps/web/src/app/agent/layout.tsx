'use client';

import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/components/layout/RouteGuards';

export default function AgentLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute roles={['AGENT']}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}
