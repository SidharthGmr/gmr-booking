'use client';

import { ProfileImageUploader } from '@/components/common/admin-media/profile-image-uploader';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { ROLE_LABELS, type Role, type UserDto } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AtSign, CalendarDays, Clock, Mail, Phone } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { formatDateTime } from './format';
import { Badge, Button, Card, CardBody, CardHeader, ErrorState, LoadingState, PageHeader } from './ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

function VerifiedBadge({ verified }: { verified: boolean }) {
  return <Badge tone={verified ? 'green' : 'amber'}>{verified ? 'Verified' : 'Not verified'}</Badge>;
}

/** One line of the account ledger: an icon chip, the label over the value, a badge on the right. */
function DetailRow({ icon, label, value, trailing }: { icon: ReactNode; label: string; value: string; trailing?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-6 py-3.5">
      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-ink-500">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{label}</p>
        <p className="truncate text-sm font-medium text-ink-900">{value}</p>
      </div>
      {trailing && <span className="shrink-0">{trailing}</span>}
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
 * Account details, the account's own photo, and a change-password form.
 *
 * Nothing here edits the account's role or its verification: those are an administrator's
 * to set, and a form that pretended otherwise would only collect edits the API refuses.
 *
 * The details come from GET /users/:id rather than the session, because the session is the
 * decoded access token and carries only userId, name, email and role - the phone number,
 * the photo and the dates live on the user row.
 */
export function AccountProfileScreen({ children }: { children?: React.ReactNode }) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const userId = (session?.user as { userId?: string } | undefined)?.userId ?? '';

  const profile = useQuery({
    queryKey: ['my-account', userId],
    queryFn: async () => (await unitOfService.UserListService.getById(userId)).data.data,
    enabled: userId !== '',
  });

  const savePhoto = useMutation({
    // Only the one field is sent; the schema's other fields are optional and an absent
    // field is left as it is, so this cannot blank the rest of the profile.
    mutationFn: async (profileImageUrl: string) => unitOfService.AccountService.updateProfile({ profileImageUrl }),
    onSuccess: () => {
      setPhotoError(null);
      void queryClient.invalidateQueries({ queryKey: ['my-account'] });
    },
    onError: (err: unknown) => setPhotoError(apiMessage(err, 'We could not save your photo.')),
  });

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

  const account: UserDto | undefined = profile.data;
  const name = account?.name ?? session?.user?.name ?? '';
  const email = account?.email ?? session?.user?.email ?? '';
  const role = (account?.role ?? session?.user?.role ?? '') as Role;

  return (
    <>
      <PageHeader title="Profile" description="Your account details, photo and password." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardBody className="p-0">
              {/* The cover band echoes the portal's dark shell, and the photo sits across its
                  edge, half on it and half on the card, the way an ID card is laid out. */}
              <div className="h-24 border-b-2 border-brand-400 bg-gradient-to-r from-ink-900 via-ink-800 to-ink-900" />

              <div className="-mt-14 flex flex-col items-center px-6 text-center">
                <ProfileImageUploader
                  value={account?.profileImageUrl ?? ''}
                  onChange={(url) => savePhoto.mutate(url)}
                  endpoint="/api/profile-image"
                  showUrlInput={false}
                  className="w-auto max-w-none gap-0"
                />
                <h2 className="mt-3 max-w-full truncate text-xl font-bold text-ink-900">{name || 'Signed in'}</h2>
                <p className="max-w-full truncate text-sm text-ink-500">{email}</p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                  <Badge tone="brand">{ROLE_LABELS[role] ?? 'Account'}</Badge>
                  {account?.isActive === false && <Badge tone="red">Disabled</Badge>}
                </div>
                <p className="mt-2 text-xs text-ink-400">{savePhoto.isPending ? 'Saving your photo…' : 'Tap the photo to change it.'}</p>
                {photoError && <p className="mt-2 w-full rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{photoError}</p>}
              </div>

              <div className="mt-4 border-t border-ink-100">
                {profile.isPending ? (
                  <LoadingState label="Loading your details" />
                ) : profile.isError ? (
                  <ErrorState onRetry={() => void profile.refetch()} />
                ) : (
                  <div className="divide-y divide-ink-100">
                    <DetailRow
                      icon={<Mail className="h-4 w-4" />}
                      label="Email"
                      value={email || 'Not set'}
                      trailing={account && <VerifiedBadge verified={account.isEmailVerified} />}
                    />
                    <DetailRow
                      icon={<Phone className="h-4 w-4" />}
                      label="Phone"
                      value={account?.phone || 'Not set'}
                      trailing={account?.phone ? <VerifiedBadge verified={account.isPhoneVerified} /> : undefined}
                    />
                    <DetailRow icon={<AtSign className="h-4 w-4" />} label="Username" value={account?.userName || 'Not set'} />
                    <DetailRow
                      icon={<CalendarDays className="h-4 w-4" />}
                      label="Member since"
                      value={account?.createdAt ? formatDateTime(account.createdAt) : '—'}
                    />
                    <DetailRow
                      icon={<Clock className="h-4 w-4" />}
                      label="Last sign-in"
                      value={account?.lastLoginAt ? formatDateTime(account.lastLoginAt) : 'This is your first visit'}
                    />
                  </div>
                )}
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
              {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              {done && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Your password has been changed.</p>}
              <Button type="submit" disabled={change.isPending}>
                {change.isPending ? 'Changing…' : 'Change password'}
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
