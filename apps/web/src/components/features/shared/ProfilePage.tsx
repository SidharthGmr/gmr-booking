import type { ChangePasswordDto, UpdateDriverProfileDto, UpdateProfileDto } from '@taxi/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { VerificationBadge } from '@/components/common/StatusBadge';
import {
  Alert,
  Avatar,
  Button,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  Input,
  PageHeader,
} from '@/components/ui';
import { useAuth, useChangePassword } from '@/hooks/useAuth';
import { useMyDriverProfile, useUpdateDriverProfile } from '@/hooks/service-hooks/useDriverService';
import { useUpdateProfile } from '@/hooks/service-hooks/useUserService';
import { formatDate, humanize } from '@/lib/utils';

function PersonalDetailsForm() {
  const { user } = useAuth();
  const update = useUpdateProfile();
  const { register, handleSubmit, reset, formState } = useForm<UpdateProfileDto>({
    defaultValues: { name: user?.name, phone: user?.phone },
  });

  useEffect(() => reset({ name: user?.name, phone: user?.phone }), [user, reset]);

  return (
    <Card>
      <CardHeader title="Personal details" description="How drivers and riders see you." />
      <CardBody>
        <form className="space-y-4" onSubmit={handleSubmit((dto) => update.mutate(dto))}>
          <Input label="Full name" error={formState.errors.name?.message} {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Too short' } })} />
          <Input
            label="Phone"
            type="tel"
            error={formState.errors.phone?.message}
            {...register('phone', { required: 'Phone is required', pattern: { value: /^\+?[0-9]{10,15}$/, message: '10–15 digits, optional +' } })}
          />
          <Input label="Email" value={user?.email ?? ''} disabled hint="Contact support to change your email." readOnly />
          <div className="flex justify-end">
            <Button type="submit" variant="dark" loading={update.isPending} disabled={!formState.isDirty}>
              Save changes
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function ChangePasswordForm() {
  const change = useChangePassword();
  const { register, handleSubmit, reset, watch, formState } = useForm<ChangePasswordDto & { confirm: string }>();

  return (
    <Card>
      <CardHeader title="Password" description="Use at least 8 characters with a letter and a number." />
      <CardBody>
        <form
          className="space-y-4"
          onSubmit={handleSubmit(({ confirm: _c, ...dto }) => change.mutate(dto, { onSuccess: () => reset() }))}
        >
          <Input label="Current password" type="password" autoComplete="current-password" error={formState.errors.currentPassword?.message} {...register('currentPassword', { required: 'Required' })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              error={formState.errors.newPassword?.message}
              {...register('newPassword', {
                required: 'Required',
                minLength: { value: 8, message: 'At least 8 characters' },
                validate: (v) => (/[A-Za-z]/.test(v) && /[0-9]/.test(v)) || 'Include a letter and a number',
              })}
            />
            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              error={formState.errors.confirm?.message}
              {...register('confirm', { validate: (v) => v === watch('newPassword') || 'Passwords do not match' })}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="dark" loading={change.isPending}>
              Update password
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function DriverLicenceCard() {
  const { data: driver } = useMyDriverProfile();
  const update = useUpdateDriverProfile();
  const { register, handleSubmit, reset, formState } = useForm<UpdateDriverProfileDto>();

  useEffect(() => {
    if (driver) reset({ licenseNumber: driver.licenseNumber, licenseExpiry: driver.licenseExpiry ?? '' });
  }, [driver, reset]);

  if (!driver) return null;

  return (
    <Card>
      <CardHeader title="Driving licence" action={<VerificationBadge status={driver.verificationStatus} />} />
      <CardBody className="space-y-4">
        {driver.verificationStatus === 'PENDING' && (
          <Alert tone="warning" title="Verification in progress">
            Our team is reviewing your licence. You can go online as soon as you’re verified.
          </Alert>
        )}
        {driver.verificationStatus === 'REJECTED' && (
          <Alert tone="danger" title="Application not approved">
            {driver.verificationNote ?? 'Please update your licence details to be reviewed again.'}
          </Alert>
        )}
        <form
          className="space-y-4"
          onSubmit={handleSubmit((dto) =>
            update.mutate({ licenseNumber: dto.licenseNumber, licenseExpiry: dto.licenseExpiry || null }),
          )}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Licence number" error={formState.errors.licenseNumber?.message} {...register('licenseNumber', { required: 'Required', minLength: { value: 5, message: 'Too short' } })} />
            <Input label="Expiry date" type="date" {...register('licenseExpiry')} />
          </div>
          <p className="text-xs text-ink-500">Changing your licence number sends your profile back for verification.</p>
          <div className="flex justify-end">
            <Button type="submit" variant="dark" loading={update.isPending} disabled={!formState.isDirty}>
              Save licence
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <>
      <PageHeader title="Profile" description="Manage your account details and security." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit">
          <CardBody className="flex flex-col items-center text-center">
            <Avatar name={user.name} size="lg" className="h-20 w-20 text-2xl" />
            <p className="mt-4 text-lg font-bold text-ink-900">{user.name}</p>
            <p className="text-sm text-ink-500">{user.email}</p>
            <div className="mt-6 w-full text-left">
              <DescriptionList
                items={[
                  { label: 'Account type', value: humanize(user.role) },
                  { label: 'Member since', value: formatDate(user.createdAt, false) },
                ]}
              />
            </div>
          </CardBody>
        </Card>
        <div className="space-y-6 lg:col-span-2">
          <PersonalDetailsForm />
          {user.role === 'DRIVER' && <DriverLicenceCard />}
          <ChangePasswordForm />
        </div>
      </div>
    </>
  );
}
