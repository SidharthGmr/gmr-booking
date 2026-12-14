'use client';

import { Suspense } from 'react';
import { RegisterPage } from '@/components/features/public/RegisterPage';

export default function Page() {
  return (
    <Suspense>
      <RegisterPage />
    </Suspense>
  );
}
