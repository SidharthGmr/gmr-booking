import { VerificationStatus, type IDriver } from '@taxi/shared';
import { CarTaxiFront, Star } from 'lucide-react';
import { useState } from 'react';
import { AvailabilityBadge, UserStatusBadge, VerificationBadge } from '@/components/common/StatusBadge';
import {
  Avatar,
  Button,
  Card,
  DataTable,
  DescriptionList,
  FilterChips,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Textarea,
  type Column,
} from '@/components/ui';
import { useDrivers, useVerifyDriver } from '@/hooks/service-hooks/useDriverService';
import { useListParams } from '@/hooks/useListParams';
import { useUpdateUserStatus } from '@/hooks/service-hooks/useUserService';
import { formatDate, humanize } from '@/lib/utils';

function DriverReviewModal({ driver, onClose }: { driver: IDriver | null; onClose: () => void }) {
  const verify = useVerifyDriver();
  const updateUser = useUpdateUserStatus();
  const [note, setNote] = useState('');
  const [rejecting, setRejecting] = useState(false);

  if (!driver) return null;
  const close = () => {
    setNote('');
    setRejecting(false);
    onClose();
  };

  return (
    <Modal
      open
      onClose={close}
      title={driver.user.name}
      description={driver.user.email}
      size="lg"
      footer={
        rejecting ? (
          <>
            <Button variant="secondary" onClick={() => setRejecting(false)}>
              Back
            </Button>
            <Button
              variant="danger"
              disabled={!note.trim()}
              loading={verify.isPending}
              onClick={() => verify.mutate({ id: driver.id, dto: { status: 'REJECTED', note: note.trim() } }, { onSuccess: close })}
            >
              Reject application
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="ghost"
              className="sm:mr-auto"
              loading={updateUser.isPending}
              onClick={() =>
                updateUser.mutate(
                  { id: driver.userId, status: driver.user.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE' },
                  { onSuccess: close },
                )
              }
            >
              {driver.user.status === 'ACTIVE' ? 'Suspend account' : 'Reactivate account'}
            </Button>
            {driver.verificationStatus !== 'REJECTED' && (
              <Button variant="secondary" onClick={() => setRejecting(true)}>
                Reject
              </Button>
            )}
            {driver.verificationStatus !== 'VERIFIED' && (
              <Button
                variant="success"
                loading={verify.isPending}
                onClick={() => verify.mutate({ id: driver.id, dto: { status: 'VERIFIED' } }, { onSuccess: close })}
              >
                Verify driver
              </Button>
            )}
          </>
        )
      }
    >
      {rejecting ? (
        <Textarea
          label="Reason for rejection"
          hint="The driver will see this message on their dashboard."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          placeholder="e.g. Licence number could not be verified. Please re-check and update it."
          autoFocus
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-ink-900">Driver</h3>
            <DescriptionList
              items={[
                { label: 'Phone', value: driver.user.phone },
                { label: 'Licence', value: <span className="font-mono">{driver.licenseNumber}</span> },
                { label: 'Licence expiry', value: formatDate(driver.licenseExpiry, false) },
                { label: 'Verification', value: <VerificationBadge status={driver.verificationStatus} /> },
                { label: 'Account', value: <UserStatusBadge status={driver.user.status} /> },
                { label: 'Availability', value: <AvailabilityBadge status={driver.availability?.status} /> },
                { label: 'Rides / rating', value: `${driver.totalRides} · ${driver.totalRatings ? driver.averageRating.toFixed(2) + '★' : 'no ratings'}` },
                { label: 'Joined', value: formatDate(driver.createdAt, false) },
              ]}
            />
            {driver.verificationNote && <p className="mt-3 rounded-xl bg-ink-50 p-3 text-xs text-ink-600">Note: {driver.verificationNote}</p>}
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold text-ink-900">Vehicles ({driver.vehicles.length})</h3>
            {driver.vehicles.length ? (
              <ul className="space-y-2">
                {driver.vehicles.map((v) => (
                  <li key={v.id} className="rounded-xl border border-ink-100 p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-ink-900">
                        {v.make} {v.model}
                      </span>
                      {v.isActive && <span className="text-xs font-semibold text-brand-700">Active</span>}
                    </div>
                    <p className="text-xs text-ink-500">
                      {v.color} · {v.year} · {humanize(v.type)} · <span className="font-mono">{v.plateNumber}</span>
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-500">No vehicles registered yet.</p>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export function DriversPage() {
  const { params, search, setSearch, filters, setFilter, setPage } = useListParams<{ verificationStatus?: VerificationStatus }>({});
  const { data, isLoading, error, refetch } = useDrivers(params);
  const [selected, setSelected] = useState<IDriver | null>(null);

  const columns: Column<IDriver>[] = [
    {
      key: 'name',
      header: 'Driver',
      cell: (d) => (
        <div className="flex items-center gap-3">
          <Avatar name={d.user.name} size="sm" />
          <div>
            <p className="font-semibold text-ink-900">{d.user.name}</p>
            <p className="text-xs text-ink-500">{d.user.phone}</p>
          </div>
        </div>
      ),
    },
    { key: 'licence', header: 'Licence', hideOnMobile: true, cell: (d) => <span className="font-mono text-xs">{d.licenseNumber}</span> },
    {
      key: 'vehicle',
      header: 'Active vehicle',
      hideOnMobile: true,
      cell: (d) => (d.activeVehicle ? `${d.activeVehicle.make} ${d.activeVehicle.model} · ${d.activeVehicle.plateNumber}` : <span className="text-ink-400">None</span>),
    },
    {
      key: 'rating',
      header: 'Rating',
      hideOnMobile: true,
      cell: (d) => (
        <span className="flex items-center gap-1">
          <Star className="h-3.5 w-3.5 fill-brand-400 text-brand-400" />
          {d.totalRatings ? d.averageRating.toFixed(2) : '—'} <span className="text-xs text-ink-400">({d.totalRides} rides)</span>
        </span>
      ),
    },
    { key: 'availability', header: 'Status', cell: (d) => <AvailabilityBadge status={d.availability?.status} /> },
    { key: 'verification', header: 'Verification', cell: (d) => <VerificationBadge status={d.verificationStatus} /> },
  ];

  return (
    <>
      <PageHeader title="Drivers" description="Verify new drivers and manage existing ones. Click a row to review." actions={<SearchInput value={search} onChange={setSearch} placeholder="Search name, phone, licence" />} />
      <div className="mb-4">
        <FilterChips
          value={filters.verificationStatus}
          onChange={(v) => setFilter('verificationStatus', v)}
          options={[
            { value: VerificationStatus.PENDING, label: 'Pending review' },
            { value: VerificationStatus.VERIFIED, label: 'Verified' },
            { value: VerificationStatus.REJECTED, label: 'Rejected' },
          ]}
        />
      </div>
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(d) => d.id}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          onRowClick={setSelected}
          empty={{ icon: <CarTaxiFront className="h-6 w-6" />, title: 'No drivers found' }}
          footer={<Pagination meta={data?.meta} onPageChange={setPage} />}
        />
      </Card>
      <DriverReviewModal driver={selected} onClose={() => setSelected(null)} />
    </>
  );
}
