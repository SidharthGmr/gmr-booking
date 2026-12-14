import type { IFleetDriver } from '@taxi/shared';
import { Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { FleetDriverFormModal } from '@/components/fleet/FleetDriverFormModal';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  FilterChips,
  PageHeader,
  Pagination,
  SearchInput,
  type Column,
} from '@/components/ui';
import {
  useCreateFleetDriver,
  useDeleteFleetDriver,
  useFleetDrivers,
  useUpdateFleetDriver,
} from '@/hooks/service-hooks/useFleetService';
import { useListParams } from '@/hooks/useListParams';
import { formatDate } from '@/lib/utils';

type ActiveFilter = 'active' | 'inactive';

export function FleetDriversPage() {
  const { params, search, setSearch, filters, setFilter, setPage } = useListParams<{ status?: ActiveFilter }>({});
  const { status, ...rest } = params;
  const { data, isLoading, error, refetch } = useFleetDrivers({
    ...rest,
    isActive: status === undefined ? undefined : status === 'active',
  });
  const create = useCreateFleetDriver();
  const update = useUpdateFleetDriver();
  const remove = useDeleteFleetDriver();
  const [editing, setEditing] = useState<IFleetDriver | null | 'new'>(null);
  const [deleting, setDeleting] = useState<IFleetDriver | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const columns: Column<IFleetDriver>[] = [
    {
      key: 'name',
      header: 'Driver',
      cell: (d) => (
        <div>
          <p className="font-semibold text-ink-900">{d.name}</p>
          <p className="text-xs text-ink-500">{d.phone}</p>
        </div>
      ),
    },
    {
      key: 'licence',
      header: 'Licence',
      hideOnMobile: true,
      cell: (d) => (
        <div>
          <p className="font-mono text-xs font-semibold">{d.licenseNumber}</p>
          {d.licenseExpiry && (
            <p className={d.licenseExpiry < today ? 'text-xs font-medium text-red-600' : 'text-xs text-ink-500'}>
              {d.licenseExpiry < today ? 'Expired ' : 'Valid till '}
              {formatDate(d.licenseExpiry, false)}
            </p>
          )}
        </div>
      ),
    },
    { key: 'cars', header: 'Default for', hideOnMobile: true, cell: (d) => `${d.carCount ?? 0} car${d.carCount === 1 ? '' : 's'}` },
    { key: 'status', header: 'Status', cell: (d) => (d.isActive ? <Badge tone="green" dot>Active</Badge> : <Badge>Inactive</Badge>) },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      cell: (d) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => setEditing(d)} aria-label="Edit" />
          <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleting(d)} aria-label="Delete" />
        </div>
      ),
    },
  ];

  const current = editing === 'new' ? null : editing;

  return (
    <>
      <PageHeader
        title="Fleet drivers"
        description="Drivers you employ for your own cars."
        actions={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search name, phone, licence" />
            <Button variant="dark" icon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              Add driver
            </Button>
          </>
        }
      />
      <div className="mb-4">
        <FilterChips
          value={filters.status}
          onChange={(v) => setFilter('status', v)}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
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
          empty={{ icon: <UserRound className="h-6 w-6" />, title: 'No drivers yet', description: 'Add the drivers who drive your cars.' }}
          footer={<Pagination meta={data?.meta} onPageChange={setPage} />}
        />
      </Card>
      <FleetDriverFormModal
        open={editing !== null}
        driver={current}
        onClose={() => setEditing(null)}
        loading={create.isPending || update.isPending}
        onSubmit={(dto) =>
          current
            ? update.mutate({ id: current.id, dto }, { onSuccess: () => setEditing(null) })
            : create.mutate(dto, { onSuccess: () => setEditing(null) })
        }
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete this driver?"
        description={`${deleting?.name} will be removed. Drivers with past bookings can’t be deleted — mark them inactive instead.`}
        confirmLabel="Delete driver"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
