import { VehicleType, type IVehicle } from '@taxi/shared';
import { Car, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { VehicleFormModal } from '@/components/common/VehicleFormModal';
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
import { useListParams } from '@/hooks/useListParams';
import { useDeleteVehicle, useUpdateVehicle, useVehicles } from '@/hooks/service-hooks/useVehicleService';
import { humanize } from '@/lib/utils';

export function AdminVehiclesPage() {
  const { params, search, setSearch, filters, setFilter, setPage } = useListParams<{ type?: VehicleType }>({});
  const { data, isLoading, error, refetch } = useVehicles(params);
  const update = useUpdateVehicle();
  const remove = useDeleteVehicle();
  const [editing, setEditing] = useState<IVehicle | null>(null);
  const [deleting, setDeleting] = useState<IVehicle | null>(null);

  const columns: Column<IVehicle>[] = [
    {
      key: 'vehicle',
      header: 'Vehicle',
      cell: (v) => (
        <div>
          <p className="font-semibold text-ink-900">
            {v.make} {v.model}
          </p>
          <p className="text-xs text-ink-500">
            {v.color} · {v.year} · {v.seats} seats
          </p>
        </div>
      ),
    },
    { key: 'plate', header: 'Plate', cell: (v) => <span className="font-mono text-xs font-semibold">{v.plateNumber}</span> },
    { key: 'type', header: 'Category', hideOnMobile: true, cell: (v) => humanize(v.type) },
    { key: 'driver', header: 'Driver', hideOnMobile: true, cell: (v) => v.driverName ?? '—' },
    { key: 'active', header: 'In use', cell: (v) => (v.isActive ? <Badge tone="brand" dot>Active</Badge> : <Badge>Inactive</Badge>) },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      cell: (v) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => setEditing(v)} aria-label="Edit" />
          <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleting(v)} aria-label="Delete" />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Vehicles" description="Every taxi registered on the platform." actions={<SearchInput value={search} onChange={setSearch} placeholder="Search plate, model, driver" />} />
      <div className="mb-4">
        <FilterChips value={filters.type} onChange={(v) => setFilter('type', v)} options={Object.values(VehicleType).map((t) => ({ value: t, label: humanize(t) }))} />
      </div>
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(v) => v.id}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          empty={{ icon: <Car className="h-6 w-6" />, title: 'No vehicles found' }}
          footer={<Pagination meta={data?.meta} onPageChange={setPage} />}
        />
      </Card>
      <VehicleFormModal
        open={!!editing}
        vehicle={editing}
        onClose={() => setEditing(null)}
        loading={update.isPending}
        onSubmit={(dto) => editing && update.mutate({ id: editing.id, dto }, { onSuccess: () => setEditing(null) })}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete this vehicle?"
        description={`${deleting?.make} ${deleting?.model} (${deleting?.plateNumber}) will be removed from ${deleting?.driverName ?? 'the driver'}’s account.`}
        confirmLabel="Delete vehicle"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
