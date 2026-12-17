'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { VerificationStatusEnum } from '@cms/types';
import { useQuery } from '@tanstack/react-query';
import { formatDateTime } from '../format';
import { Badge, Card, CardBody, CardHeader, ErrorState, LoadingState } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">{label}</p>
      <p className="mt-0.5 text-sm text-ink-900">{value}</p>
    </div>
  );
}

/**
 * The driver's own record, read-only.
 *
 * Verification is shown but not editable: a driver approving their own licence is exactly
 * what the API refuses, and a form offering it would be a lie about what is possible.
 * Corrections go through the office.
 */
export function DriverProfileCard() {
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

  return (
    <Card>
      <CardHeader
        title="Driver record"
        description="Held by the office. Ask them to correct anything that is wrong."
        action={
          <Badge tone={verified ? 'green' : driver.verificationStatus === VerificationStatusEnum.Rejected ? 'red' : 'amber'}>
            {verified ? 'Verified' : driver.verificationStatus === VerificationStatusEnum.Rejected ? 'Rejected' : 'Awaiting verification'}
          </Badge>
        }
      />
      <CardBody className="grid grid-cols-2 gap-4">
        <Row label="Licence" value={driver.licenseNumber} />
        <Row label="Licence expiry" value={formatDateTime(driver.licenseExpiry)} />
        <Row label="Phone" value={driver.phone} />
        <Row label="Joined" value={formatDateTime(driver.joinedAt)} />
        {driver.verificationNotes ? (
          <div className="col-span-2">
            <Row label="Notes from the office" value={driver.verificationNotes} />
          </div>
        ) : null}
        {!verified ? (
          <p className="col-span-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            You cannot go online or take rides until the office has verified your licence.
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
