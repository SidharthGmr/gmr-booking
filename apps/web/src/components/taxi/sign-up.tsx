'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { cn } from '@/lib/utils';
import { CarTaxiFront, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Card, CardBody } from './ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

type Kind = 'customer' | 'driver';

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

function TextField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  required,
  placeholder,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink-800">
        {label}
        {required ? <span className="text-red-600"> *</span> : null}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        autoComplete={type === 'password' ? 'new-password' : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-ink-200 px-3 text-sm text-ink-900 outline-none placeholder:text-ink-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
      />
      {hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
    </div>
  );
}

/**
 * Public sign-up, as a rider or as a driver.
 *
 * The choice picks which endpoint is called, and the endpoint decides the role. There is
 * deliberately no role in the request body and no third option: an administrator account
 * is made by another administrator, never by filling in a public form.
 */
export function TaxiSignUp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [kind, setKind] = useState<Kind>(searchParams.get('role') === 'driver' ? 'driver' : 'customer');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [city, setCity] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const common = { name: name.trim(), email: email.trim(), phone: phone.trim(), password, confirmPassword };
      const response =
        kind === 'driver'
          ? await unitOfService.AccountService.registerDriver({
              ...common,
              licenseNumber: licenseNumber.trim(),
              licenseExpiry: licenseExpiry || null,
              city: city.trim() || null,
            })
          : await unitOfService.AccountService.registerCustomer(common);

      if (!response?.data?.success) throw new Error(response?.data?.message ?? 'We could not create that account.');
      setDone(true);
    } catch (err: unknown) {
      setError(apiMessage(err, err instanceof Error ? err.message : 'We could not create that account.'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Card>
        <CardBody className="space-y-4 text-center">
          <span aria-hidden className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-400 text-ink-900">
            <CarTaxiFront className="h-6 w-6" />
          </span>
          <h2 className="text-xl font-bold text-ink-900">Account created</h2>
          <p className="text-sm text-ink-600">
            {kind === 'driver'
              ? 'Sign in to set up your cab. You can take rides once the office has verified your licence.'
              : 'Sign in and book your first ride.'}
          </p>
          <Button fullWidth onClick={() => router.push('/login')}>
            Go to sign in
          </Button>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardBody className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Create your account</h1>
          <p className="mt-1 text-sm text-ink-500">Riding with us, or driving for us?</p>
        </div>

        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
          {(
            [
              { value: 'customer' as const, label: 'I need rides', icon: UserRound },
              { value: 'driver' as const, label: 'I want to drive', icon: CarTaxiFront },
            ] satisfies Array<{ value: Kind; label: string; icon: typeof UserRound }>
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={kind === option.value}
              onClick={() => setKind(option.value)}
              className={cn(
                'flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-semibold transition',
                kind === option.value ? 'border-brand-400 bg-brand-50 text-ink-900 ring-2 ring-brand-200' : 'border-ink-200 text-ink-600 hover:border-ink-300'
              )}
            >
              <option.icon className="h-5 w-5" />
              {option.label}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <TextField id="name" label="Full name" value={name} onChange={setName} required />
          <TextField id="email" label="Email" type="email" value={email} onChange={setEmail} required />
          <TextField id="phone" label="Mobile number" value={phone} onChange={setPhone} required placeholder="10-digit mobile number" />

          {kind === 'driver' ? (
            <>
              <TextField
                id="licence"
                label="Driving licence number"
                value={licenseNumber}
                onChange={setLicenseNumber}
                required
                hint="The office checks this before you can take rides."
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField id="licence-expiry" label="Licence expiry" type="date" value={licenseExpiry} onChange={setLicenseExpiry} />
                <TextField id="city" label="City" value={city} onChange={setCity} />
              </div>
            </>
          ) : null}

          <TextField id="password" label="Password" type="password" value={password} onChange={setPassword} required hint="At least 8 characters." />
          <TextField id="confirm" label="Confirm password" type="password" value={confirmPassword} onChange={setConfirmPassword} required />

          {error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}

          <Button type="submit" size="lg" fullWidth loading={busy}>
            {kind === 'driver' ? 'Apply to drive' : 'Create account'}
          </Button>
        </form>

        <p className="text-center text-sm text-ink-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-ink-900 underline-offset-2 hover:underline">
            Sign in
          </Link>
        </p>
      </CardBody>
    </Card>
  );
}
