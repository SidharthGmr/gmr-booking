'use client';

import type { LoginDto } from '@taxi/shared';
import { Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Alert, Button, Input } from '@/components/ui';
import { homePathFor, useLogin } from '@/hooks/useAuth';
import { getErrorMessage } from '@/services/api-client';
import { AuthLayout } from './AuthLayout';

const DEMO_ACCOUNTS = [
  { label: 'Rider', email: 'customer@swiftcab.dev', password: 'Customer@123' },
  { label: 'Driver', email: 'driver@swiftcab.dev', password: 'Driver@123' },
  { label: 'Agent', email: 'agent@swiftcab.dev', password: 'Agent@123' },
  { label: 'Admin', email: 'admin@swiftcab.dev', password: 'Admin@123' },
];

export function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginDto>();

  const from = searchParams?.get('from') ?? null;

  const onSubmit = handleSubmit((dto) =>
    login.mutate(dto, {
      onSuccess: (auth) => router.replace(from ?? homePathFor(auth.user.role)),
    }),
  );

  return (
    <AuthLayout
      title="Welcome back"
      subtitle={
        <>
          New to Gaddiwala?{' '}
          <Link href="/register" className="font-semibold text-ink-900 underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
      aside={{
        title: 'Pick up where you left off.',
        points: ['Track your ride in real time', 'See every past trip and receipt', 'Rate drivers after each ride'],
      }}
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {login.isError && <Alert tone="danger">{getErrorMessage(login.error)}</Alert>}
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          leftIcon={<Mail className="h-4 w-4" />}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email', { required: 'Email is required' })}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          leftIcon={<Lock className="h-4 w-4" />}
          placeholder="••••••••"
          error={errors.password?.message}
          {...register('password', { required: 'Password is required' })}
        />
        <Button type="submit" size="lg" fullWidth loading={login.isPending}>
          Sign in
        </Button>
      </form>

      <div className="mt-8 rounded-2xl border border-dashed border-ink-200 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Demo accounts</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.label}
              type="button"
              className="rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-ink-200"
              onClick={() => {
                setValue('email', a.email);
                setValue('password', a.password);
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}
