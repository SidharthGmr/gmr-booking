'use client';

import type { RegisterDto, RegistrableRole } from '@taxi/shared';
import { Briefcase, CarTaxiFront, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Alert, Button, Input } from '@/components/ui';
import { homePathFor, useRegister } from '@/hooks/useAuth';
import { ApiClientError, getErrorMessage } from '@/services/api-client';
import { cn } from '@/lib/utils';
import { AuthLayout } from './AuthLayout';
import { useEffect } from 'react';

type FormValues = RegisterDto & { confirmPassword: string };

const ROLES: { value: RegistrableRole; title: string; body: string; icon: typeof UserRound }[] = [
  { value: 'CUSTOMER', title: 'I need rides', body: 'Book and track taxis', icon: UserRound },
  { value: 'DRIVER', title: 'I want to drive', body: 'Earn on your schedule', icon: CarTaxiFront },
  { value: 'AGENT', title: 'I run a fleet', body: 'Your cars, drivers & bookings', icon: Briefcase },
];

export function RegisterPage() {
  const router = useRouter();
  const params = useSearchParams();
  const registerMutation = useRegister();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      role:
        params?.get('role') === 'driver'
          ? 'DRIVER'
          : params?.get('role') === 'agent'
            ? 'AGENT'
            : 'CUSTOMER',
    },
  });
  const role = watch('role');

  // Map server-side field errors back onto the form.
  useEffect(() => {
    const err = registerMutation.error;
    if (err instanceof ApiClientError) {
      err.fieldErrors.forEach((f) => setError(f.field as keyof FormValues, { message: f.message }));
    }
  }, [registerMutation.error, setError]);

  const onSubmit = handleSubmit(({ confirmPassword: _confirm, ...dto }) => {
    const payload: RegisterDto =
      dto.role === 'DRIVER'
        ? { ...dto, licenseExpiry: dto.licenseExpiry || undefined }
        : { name: dto.name, email: dto.email, phone: dto.phone, password: dto.password, role: dto.role };
    registerMutation.mutate(payload, {
      onSuccess: (auth) => router.replace(homePathFor(auth.user.role)),
    });
  });

  return (
    <AuthLayout
      title="Create your account"
      subtitle={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-ink-900 underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
      aside={
        role === 'DRIVER'
          ? {
              title: 'Drive with Gaddiwala.',
              points: [
                'Quick licence verification by our team',
                'Go online whenever you want',
                'Cash fares, tracked transparently',
              ],
            }
          : role === 'AGENT'
            ? {
                title: 'Run your fleet on Gaddiwala.',
                points: [
                  'Add your own cars and drivers',
                  'Create and assign bookings in seconds',
                  'Only you see your fleet',
                ],
              }
            : {
                title: 'Rides that show up.',
                points: ['Upfront fare before you book', 'Verified, rated drivers', 'Live ride status'],
              }
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Account type">
          {ROLES.map(({ value, title, body, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={role === value}
              onClick={() => setValue('role', value)}
              className={cn(
                'rounded-2xl border-2 p-4 text-left transition',
                role === value ? 'border-brand-400 bg-brand-50' : 'border-ink-100 hover:border-ink-200',
              )}
            >
              <Icon className={cn('h-5 w-5', role === value ? 'text-brand-700' : 'text-ink-400')} />
              <p className="mt-2 text-sm font-semibold text-ink-900">{title}</p>
              <p className="text-xs text-ink-500">{body}</p>
            </button>
          ))}
        </div>

        {registerMutation.isError && <Alert tone="danger">{getErrorMessage(registerMutation.error)}</Alert>}

        <Input
          label="Full name"
          autoComplete="name"
          placeholder="Aarav Sharma"
          error={errors.name?.message}
          {...register('name', {
            required: 'Name is required',
            minLength: { value: 2, message: 'Name is too short' },
          })}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
            })}
          />
          <Input
            label="Phone"
            type="tel"
            autoComplete="tel"
            placeholder="+919812345678"
            error={errors.phone?.message}
            {...register('phone', {
              required: 'Phone is required',
              pattern: { value: /^\+?[0-9]{10,15}$/, message: '10–15 digits, optional +' },
            })}
          />
        </div>

        {role === 'DRIVER' && (
          <div className="grid animate-fade-in gap-5 rounded-2xl bg-ink-50 p-4 sm:grid-cols-2">
            <Input
              label="Driving licence number"
              placeholder="DL-0420230012345"
              error={errors.licenseNumber?.message}
              {...register('licenseNumber', {
                validate: (v) => (role !== 'DRIVER' || (v && v.trim().length >= 5) ? true : 'Licence number is required'),
              })}
            />
            <Input
              label="Licence expiry"
              type="date"
              error={errors.licenseExpiry?.message}
              {...register('licenseExpiry')}
            />
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            hint="8+ characters with a letter and a number"
            error={errors.password?.message}
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'At least 8 characters' },
              validate: (v) => (/[A-Za-z]/.test(v) && /[0-9]/.test(v)) || 'Include a letter and a number',
            })}
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              validate: (v) => v === watch('password') || 'Passwords do not match',
            })}
          />
        </div>

        <Button type="submit" size="lg" fullWidth loading={registerMutation.isPending}>
          {role === 'DRIVER' ? 'Apply to drive' : 'Create account'}
        </Button>
        {role === 'DRIVER' && (
          <p className="text-center text-xs text-ink-500">
            You can add your vehicle right after sign-up. Our team verifies new drivers before their first ride.
          </p>
        )}
      </form>
    </AuthLayout>
  );
}
