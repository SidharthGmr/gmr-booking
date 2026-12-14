import { VehicleType, type IFleetCar } from '@taxi/shared';
import { Car, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FleetCarFormModal } from '@/components/fleet/FleetCarFormModal';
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
import { useCreateFleetCar, useDeleteFleetCar, useFleetCars, useUpdateFleetCar } from '@/hooks/service-hooks/useFleetService';
import { useListParams } from '@/hooks/useListParams';
import { humanize } from '@/lib/utils';

export function FleetCarsPage() {
  const { params, search, setSearch, filters, setFilter, setPage } = useListParams<{ type?: VehicleType }>({});
  const { data, isLoading, error, refetch } = useFleetCars(params);
  const create = useCreateFleetCar();
  const update = useUpdateFleetCar();
  const remove = useDeleteFleetCar();
  const [editing, setEditing] = useState<IFleetCar | null | 'new'>(null);
  const [deleting, setDeleting] = useState<IFleetCar | null>(null);

  const columns: Column<IFleetCar>[] = [
    {
      key: 'car',
      header: 'Car',
      cell: (c) => (
        <div>
          <p className="font-semibold text-ink-900">
            {c.make} {c.model}
          </p>
          <p className="text-xs text-ink-500">
            {c.color} · {c.year} · {c.seats} seats
          </p>
        </div>
      ),
    },
    { key: 'plate', header: 'Plate', cell: (c) => <span className="font-mono text-xs font-semibold">{c.plateNumber}</span> },
    { key: 'type', header: 'Category', hideOnMobile: true, cell: (c) => humanize(c.type) },
    {
      key: 'driver',
      header: 'Default driver',
      hideOnMobile: true,
      cell: (c) =>
        c.defaultDriver ? (
          <div>
            <p className="text-sm text-ink-900">{c.defaultDriver.name}</p>
            <p className="text-xs text-ink-500">{c.defaultDriver.phone}</p>
          </div>
        ) : (
          <span className="text-ink-400">—</span>
        ),
    },
    { key: 'status', header: 'Status', cell: (c) => (c.isActive ? <Badge tone="green" dot>Active</Badge> : <Badge>Inactive</Badge>) },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      cell: (c) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => setEditing(c)} aria-label="Edit" />
          <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleting(c)} aria-label="Delete" />
        </div>
      ),
    },
  ];

  const current = editing === 'new' ? null : editing;

  return (
    <>
      <PageHeader
        title="Fleet cars"
        description="Cars you own and rent out with your own drivers."
        actions={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search plate, make, model" />
            <Button variant="dark" icon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              Add car
            </Button>
          </>
        }
      />
      <div className="mb-4">
        <FilterChips value={filters.type} onChange={(v) => setFilter('type', v)} options={Object.values(VehicleType).map((t) => ({ value: t, label: humanize(t) }))} />
      </div>
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(c) => c.id}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          empty={{ icon: <Car className="h-6 w-6" />, title: 'No cars yet', description: 'Add the cars you own to start taking rentals.' }}
          footer={<Pagination meta={data?.meta} onPageChange={setPage} />}
        />
      </Card>
      <FleetCarFormModal
        open={editing !== null}
        car={current}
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
        title="Delete this car?"
        description={`${deleting?.make} ${deleting?.model} (${deleting?.plateNumber}) will be removed. Cars with past bookings can’t be deleted — mark them inactive instead.`}
        confirmLabel="Delete car"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
