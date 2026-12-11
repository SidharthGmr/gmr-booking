import AuthLayout from '@/components/account/auth-layout';
import SignUpModule from '@/components/account/sign-up';
import config from '@/config';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: `Create your account - ${config.appName}`,
};

export default function SignUpPage() {
  return (
    <AuthLayout contentClassName="max-w-[520px]">
      {/* The form reads ?role=driver, so it has to sit under a Suspense boundary. */}
      <Suspense fallback={null}>
        <SignUpModule />
      </Suspense>
    </AuthLayout>
  );
}
