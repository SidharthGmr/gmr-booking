import AuthLayout from '@/components/account/auth-layout';
import LoginModule from '@/components/account/login';
import config from '@/config';
import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: `Sign in - ${config.appName}`,
};

export default function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle={
        <>
          New to Gaddiwala?{' '}
          <Link href="/sign-up" className="font-semibold text-ink-900 underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
      aside={{
        title: 'Your fleet is waiting.',
        points: ["Today's bookings, all in one place", 'Know which cab is free right now', 'Fill the empty return before it runs'],
      }}
    >
      <LoginModule />
    </AuthLayout>
  );
}
