'use client';

import type { ReactNode } from 'react';
import { GuestOnlyRoute } from '@/components/layout/RouteGuards';

export default function GuestLayout({ children }: { children: ReactNode }) {
  return <GuestOnlyRoute>{children}</GuestOnlyRoute>;
}
