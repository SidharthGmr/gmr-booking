import type { IVehicle } from '@taxi/shared';
import { Car, CheckCircle2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { VehicleFormModal } from '@/components/common/VehicleFormModal';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
} from '@/components/ui';
import {
  useActivateVehicle,
  useCreateVehicle,
  useDeleteVehicle,
  useMyVehicles,
  useUpdateVehicle,
} from '@/hooks/service-hooks/useVehicleService';
import { cn, humanize } from '@/lib/utils';

export function VehiclesPage() {
  const { data: vehicles, isLoading, error, refetch } = useMyVehicles();
  const create = useCreateVehicle();
  const update = useUpdateVehicle();
  const activate = useActivateVehicle();
  const remove = useDeleteVehicle();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<IVehicle | null>(null);
  const [deleting, setDeleting] = useState<IVehicle | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <>
      <PageHeader
        title="My vehicles"
        description="The active vehicle is shown to riders when you accept a ride."
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Add vehicle
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      ) : vehicles?.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {vehicles.map((v) => (
            <Card key={v.id} className={cn('flex flex-col p-5', v.isActive && 'ring-2 ring-brand-400')}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-900 text-brand-400">
                  <Car className="h-6 w-6" />
                </div>
                {v.isActive ? <Badge tone="brand" dot>Active</Badge> : <Badge>Inactive</Badge>}
              </div>
              <p className="mt-4 text-lg font-bold text-ink-900">
                {v.make} {v.model}
              </p>
              <p className="text-sm text-ink-500">
                {v.color} · {v.year} · {humanize(v.type)} · {v.seats} seats
              </p>
              <span className="mt-3 w-fit rounded-lg border-2 border-ink-900 px-2 py-0.5 font-mono text-sm font-bold tracking-wider">
                {v.plateNumber}
              </span>
              <div className="mt-5 flex gap-2 border-t border-ink-100 pt-4">
                {!v.isActive && (
                  <Button
                    size="sm"
                    variant="dark"
                    icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    loading={activate.isPending && activate.variables === v.id}
                    onClick={() => activate.mutate(v.id)}
                  >
                    Set active
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setEditing(v);
                    setFormOpen(true);
                  }}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto text-red-600 hover:bg-red-50"
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => setDeleting(v)}
                  aria-label="Remove vehicle"
                />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Car className="h-6 w-6" />}
            title="No vehicles yet"
            description="Add the car you drive. Your first vehicle becomes your active vehicle automatically."
            action={
              <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                Add your first vehicle
              </Button>
            }
          />
        </Card>
      )}

      <VehicleFormModal
        open={formOpen}
        vehicle={editing}
        onClose={() => setFormOpen(false)}
        loading={create.isPending || update.isPending}
        onSubmit={(dto) =>
          editing
            ? update.mutate({ id: editing.id, dto }, { onSuccess: () => setFormOpen(false) })
            : create.mutate(dto, { onSuccess: () => setFormOpen(false) })
        }
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Remove this vehicle?"
        description={
          deleting && (
            <>
              <strong className="text-ink-900">
                {deleting.make} {deleting.model} ({deleting.plateNumber})
              </strong>{' '}
              will be removed from your account. Past rides keep their history.
            </>
          )
        }
        confirmLabel="Remove vehicle"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
