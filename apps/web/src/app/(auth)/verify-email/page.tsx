import { Suspense } from 'react';
import { Metadata } from 'next';
import config from '@/config';
import VerifyEmailModule from '@/components/account/verify-email';
import AuthLayout from '@/components/account/auth-layout';

export const metadata: Metadata = {
  title: `Verify Email - ${config.appName}`,
};

export default function VerifyEmailPage() {
  return (
    <AuthLayout 
      
      aside={{
        title: 'Run the fleet, not the phone.',
        points: ['Take bookings today or weeks ahead', 'See at a glance which cab is free', 'Sell the empty return before it leaves'],
      }}
    >
      <Suspense fallback={null}>
        <VerifyEmailModule />
      </Suspense>
    </AuthLayout>
  );
}
