import AuthLayout from '@/components/account/auth-layout';
import SignUpModule from '@/components/account/sign-up';
import config from '@/config';
import { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: `Create your account - ${config.appName}`,
};

export default function SignUpPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle={
        <>
          Already have an account in Gaddiwala?{' '}
          <Link href="/admin" className="font-semibold text-ink-900 underline-offset-4 hover:underline">
            Sign In
          </Link>
        </>
      }
      aside={{
        title: 'Pick up where you left off.',
        points: ['Track your ride in real time', 'See every past trip and receipt', 'Rate drivers after each ride'],
      }}
    >
     
      
      <Suspense fallback={null}>
        <SignUpModule />
      </Suspense>
    </AuthLayout>


  );
}
