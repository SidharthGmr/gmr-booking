'use client';

import { Suspense } from 'react';
import { LoginPage } from '@/components/features/public/LoginPage';

export default function Page() {
  return (
    <Suspense>
      <LoginPage />
    </Suspense>
  );
}
