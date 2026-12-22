'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { VerificationStatusEnum, type UpdateDriverProfileModel } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { formatDateTime } from '../format';
import { Badge, Button, Card, CardBody, CardHeader, ErrorState, LoadingState } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

/** Prisma dates arrive as ISO strings; a date input wants yyyy-mm-dd. */
const toDateInput = (value: Date | string | null): string => {
  if (!value) return '';
  const iso = typeof value === 'string' ? value : value.toISOString();
  return iso.slice(0, 10);
};

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">{label}</p>
      <p className="mt-0.5 text-sm text-ink-900">{value || <span className="text-ink-400">Not provided yet</span>}</p>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  required,
  placeholder,
  type = 'text',
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  type?: string;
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
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-ink-200 px-3 text-sm text-ink-900 outline-none placeholder:text-ink-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
      />
      {hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
    </div>
  );
}

/**
 * The details the driver supplies themself: contact and licence. A sign-up —
 * Google especially — can create the account with none of these, so this form is
 * how the record gets completed. Changing the licence number sends the record
 * back for verification on the API side; the driver cannot approve themself.
 */
function DriverDetailsForm({
  initial,
  onDone,
}: {
  initial: { phone: string | null; licenseNumber: string | null; licenseExpiry: Date | string | null; city: string | null };
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [licenseNumber, setLicenseNumber] = useState(initial.licenseNumber ?? '');
  const [licenseExpiry, setLicenseExpiry] = useState(toDateInput(initial.licenseExpiry));
  const [city, setCity] = useState(initial.city ?? '');
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      // Only what changed is sent: the API treats an absent key as "leave it be",
      // and an untouched licence must not retrigger re-verification.
      const payload: UpdateDriverProfileModel = {};
      if (phone.trim() && phone.trim() !== (initial.phone ?? '')) payload.phone = phone.trim();
      if (licenseNumber.trim() && licenseNumber.trim().toUpperCase() !== (initial.licenseNumber ?? '')) payload.licenseNumber = licenseNumber.trim();
      if (licenseExpiry && licenseExpiry !== toDateInput(initial.licenseExpiry)) payload.licenseExpiry = licenseExpiry;
      if (city.trim() !== (initial.city ?? '')) payload.city = city.trim() || null;
      return unitOfService.DriverPortalService.updateProfile(payload);
    },
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['driver-profile'] });
      onDone();
    },
    // Duplicate phone/licence 409s land here with the right message already.
    onError: (err: unknown) => setError(apiMessage(err, 'We could not save your details.')),
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="driver-phone" label="Phone" value={phone} onChange={setPhone} required placeholder="10-digit mobile number" />
        <Field id="driver-city" label="City" value={city} onChange={setCity} placeholder="Where you drive" />
        <Field
          id="driver-licence"
          label="Driving licence number"
          value={licenseNumber}
          onChange={setLicenseNumber}
          required
          placeholder="As printed on your licence"
          hint="The office checks this before you can take rides."
        />
        <Field id="driver-licence-expiry" label="Licence expiry" type="date" value={licenseExpiry} onChange={setLicenseExpiry} />
      </div>
      {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save details'}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/**
 * The driver's own record.
 *
 * Contact and licence details are theirs to edit; verification is shown but not
 * editable, because a driver approving their own licence is exactly what the API
 * refuses, and a form offering it would be a lie about what is possible.
 */
export function DriverProfileCard() {
  const [editing, setEditing] = useState(false);
  const profile = useQuery({
    queryKey: ['driver-profile'],
    queryFn: async () => (await unitOfService.DriverPortalService.getProfile()).data.data,
  });

  if (profile.isLoading) {
    return (
      <Card>
        <LoadingState label="Loading your driver record" />
      </Card>
    );
  }
  if (profile.isError || !profile.data) {
    return (
      <Card>
        <ErrorState title="Driver record unavailable" onRetry={() => void profile.refetch()} />
      </Card>
    );
  }

  const driver = profile.data.driver;
  const verified = driver.verificationStatus === VerificationStatusEnum.Approved;
  const detailsMissing = !driver.licenseNumber || !driver.phone;

  return (
    <Card>
      <CardHeader
        title="Driver record"
        description="Your contact and licence details; verification is done by the office."
        action={
          <Badge tone={verified ? 'green' : driver.verificationStatus === VerificationStatusEnum.Rejected ? 'red' : 'amber'}>
            {verified ? 'Verified' : driver.verificationStatus === VerificationStatusEnum.Rejected ? 'Rejected' : 'Awaiting verification'}
          </Badge>
        }
      />
      <CardBody className="space-y-4">
        {editing ? (
          <DriverDetailsForm
            initial={{ phone: driver.phone, licenseNumber: driver.licenseNumber, licenseExpiry: driver.licenseExpiry, city: driver.city }}
            onDone={() => setEditing(false)}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Row label="Licence" value={driver.licenseNumber} />
              <Row label="Licence expiry" value={driver.licenseExpiry ? formatDateTime(driver.licenseExpiry) : null} />
              <Row label="Phone" value={driver.phone} />
              <Row label="City" value={driver.city} />
              <Row label="Joined" value={formatDateTime(driver.joinedAt)} />
              {driver.verificationNotes ? (
                <div className="col-span-2">
                  <Row label="Notes from the office" value={driver.verificationNotes} />
                </div>
              ) : null}
            </div>
            {detailsMissing ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Add your phone number and driving licence so the office can verify you. You cannot go online or take rides until then.
              </p>
            ) : !verified ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                You cannot go online or take rides until the office has verified your licence.
              </p>
            ) : null}
            <Button type="button" onClick={() => setEditing(true)}>
              {detailsMissing ? 'Add your details' : 'Edit details'}
            </Button>
          </>
        )}
      </CardBody>
    </Card>
  );
}
