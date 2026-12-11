'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { ROLE_LABELS, type Role } from '@cms/types';
import { useMutation } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useState, type FormEvent } from 'react';
import { Avatar, Button, Card, CardBody, CardHeader, PageHeader } from './ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

function Labelled({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">{label}</p>
      <p className="mt-0.5 text-sm text-ink-900">{value}</p>
    </div>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink-800">
        {label}
      </label>
      <input
        id={id}
        type="password"
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-ink-200 px-3 text-sm text-ink-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
      />
    </div>
  );
}

/**
 * Account details and a change-password form.
 *
 * Nothing here edits the account's role or its verification: those are an administrator's
 * to set, and a form that pretended otherwise would only collect edits the API refuses.
 */
export function AccountProfileScreen({ children }: { children?: React.ReactNode }) {
  const { data: session } = useSession();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const change = useMutation({
    mutationFn: async () => unitOfService.AccountService.changePassword({ currentPassword, newPassword, confirmPassword }),
    onSuccess: () => {
      setError(null);
      setDone(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (err: unknown) => {
      setDone(false);
      setError(apiMessage(err, 'We could not change your password.'));
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    // Checked here only to save a round trip; the API checks all of it again.
    if (newPassword !== confirmPassword) {
      setError('The two new passwords do not match.');
      return;
    }
    change.mutate();
  };

  const name = session?.user?.name ?? '';
  const email = session?.user?.email ?? '';
  const role = (session?.user?.role ?? '') as Role;

  return (
    <>
      <PageHeader title="Profile" description="Your account details and password." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Account" />
            <CardBody className="space-y-5">
              <div className="flex items-center gap-4">
                <Avatar name={name || 'Account'} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold text-ink-900">{name || 'Signed in'}</p>
                  <p className="truncate text-sm text-ink-500">{email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 border-t border-ink-100 pt-4">
                <Labelled label="Role" value={ROLE_LABELS[role] ?? 'Account'} />
                <Labelled label="Email" value={email || 'Not set'} />
              </div>
            </CardBody>
          </Card>

          {children}
        </div>

        <Card>
          <CardHeader title="Change password" description="Your current password is required, even while you are signed in." />
          <CardBody>
            <form onSubmit={onSubmit} className="space-y-4">
              <PasswordField
                id="current-password"
                label="Current password"
                value={currentPassword}
                onChange={setCurrentPassword}
                autoComplete="current-password"
              />
              <PasswordField id="new-password" label="New password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
              <PasswordField
                id="confirm-password"
                label="Confirm new password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
              />
              <p className="text-xs text-ink-500">At least 8 characters, with a letter and a number.</p>

              {error ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  {error}
                </p>
              ) : null}
              {done ? (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
                  Your password has been changed. You are still signed in here; other devices stay signed in too.
                </p>
              ) : null}

              <Button type="submit" loading={change.isPending} disabled={!currentPassword || !newPassword || !confirmPassword}>
                Change password
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
