import { calculateFare, type CreateFareRuleDto, type IFareRule } from '@taxi/shared';
import { CheckCircle2, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageHeader,
  Skeleton,
} from '@/components/ui';
import {
  useActivateFareRule,
  useCreateFareRule,
  useDeleteFareRule,
  useFareRules,
  useUpdateFareRule,
} from '@/hooks/service-hooks/useFareService';
import { cn, formatDate, formatMoney } from '@/lib/utils';

const SAMPLE_TRIPS = [3, 8, 15];

function FareRuleModal({ open, rule, onClose }: { open: boolean; rule: IFareRule | null; onClose: () => void }) {
  const create = useCreateFareRule();
  const update = useUpdateFareRule();
  const { register, handleSubmit, reset, watch, formState } = useForm<CreateFareRuleDto>();

  useEffect(() => {
    if (open) reset(rule ? { name: rule.name, baseFare: rule.baseFare, perKmRate: rule.perKmRate, minimumFare: rule.minimumFare } : { name: '', baseFare: 50, perKmRate: 14, minimumFare: 80, isActive: false });
  }, [open, rule, reset]);

  const [base, perKm, min] = [Number(watch('baseFare')) || 0, Number(watch('perKmRate')) || 0, Number(watch('minimumFare')) || 0];
  const money = { valueAsNumber: true, required: 'Required', min: { value: 0, message: 'Cannot be negative' } } as const;
  const e = formState.errors;

  const submit = handleSubmit((dto) => {
    const done = { onSuccess: onClose };
    if (rule) {
      const { isActive: _ignored, ...rest } = dto;
      update.mutate({ id: rule.id, dto: rest }, done);
    } else create.mutate(dto, done);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={rule ? 'Edit fare rule' : 'New fare rule'}
      description="Fare = max(base fare + distance × per-km rate, minimum fare). Existing bookings keep the fare they were booked at."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="dark" loading={create.isPending || update.isPending} onClick={submit}>
            {rule ? 'Save changes' : 'Create fare rule'}
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(ev) => ev.preventDefault()}>
        <Input label="Name" placeholder="Standard City Fare" error={e.name?.message} {...register('name', { required: 'Required', minLength: { value: 3, message: 'Too short' } })} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Base fare" type="number" step="0.01" error={e.baseFare?.message} {...register('baseFare', money)} />
          <Input label="Per km" type="number" step="0.01" error={e.perKmRate?.message} {...register('perKmRate', { ...money, min: { value: 0.01, message: 'Must be > 0' } })} />
          <Input label="Minimum fare" type="number" step="0.01" error={e.minimumFare?.message} {...register('minimumFare', money)} />
        </div>
        {!rule && (
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" className="h-4 w-4 rounded border-ink-300 accent-ink-900" {...register('isActive')} />
            Make this the active fare immediately
          </label>
        )}
        <div className="rounded-xl bg-ink-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Preview</p>
          <div className="mt-2 grid grid-cols-3 gap-3 text-center">
            {SAMPLE_TRIPS.map((km) => (
              <div key={km} className="rounded-lg bg-white p-2">
                <p className="text-xs text-ink-500">{km} km trip</p>
                <p className="font-bold text-ink-900">{formatMoney(calculateFare(km, { baseFare: base, perKmRate: perKm, minimumFare: min }).estimatedFare)}</p>
              </div>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}

export function FareRulesPage() {
  const { data, isLoading, error, refetch } = useFareRules({ limit: 50 });
  const activate = useActivateFareRule();
  const remove = useDeleteFareRule();
  const [modal, setModal] = useState<{ open: boolean; rule: IFareRule | null }>({ open: false, rule: null });
  const [deleting, setDeleting] = useState<IFareRule | null>(null);

  return (
    <>
      <PageHeader
        title="Fare rules"
        description="Only the active rule prices new bookings."
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true, rule: null })}>
            New fare rule
          </Button>
        }
      />
      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      ) : data?.items.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.items.map((r) => (
            <Card key={r.id} className={cn('flex flex-col p-5', r.isActive && 'ring-2 ring-brand-400')}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold text-ink-900">{r.name}</h3>
                {r.isActive ? <Badge tone="brand" dot>Active</Badge> : <Badge>Inactive</Badge>}
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  ['Base', r.baseFare],
                  ['Per km', r.perKmRate],
                  ['Minimum', r.minimumFare],
                ].map(([label, value]) => (
                  <div key={label as string} className="rounded-xl bg-ink-50 p-2">
                    <dt className="text-xs text-ink-500">{label}</dt>
                    <dd className="font-bold text-ink-900">{formatMoney(value as number)}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-ink-500">Updated {formatDate(r.updatedAt)}</p>
              <div className="mt-4 flex gap-2 border-t border-ink-100 pt-4">
                {!r.isActive && (
                  <Button size="sm" variant="dark" icon={<CheckCircle2 className="h-3.5 w-3.5" />} loading={activate.isPending && activate.variables === r.id} onClick={() => activate.mutate(r.id)}>
                    Activate
                  </Button>
                )}
                <Button size="sm" variant="secondary" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => setModal({ open: true, rule: r })}>
                  Edit
                </Button>
                {!r.isActive && (
                  <Button size="sm" variant="ghost" className="ml-auto text-red-600 hover:bg-red-50" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleting(r)} aria-label="Delete" />
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Tag className="h-6 w-6" />}
            title="No fare rules yet"
            description="Riders can’t book until a fare rule is active."
            action={<Button onClick={() => setModal({ open: true, rule: null })}>Create the first fare rule</Button>}
          />
        </Card>
      )}
      <FareRuleModal open={modal.open} rule={modal.rule} onClose={() => setModal({ open: false, rule: null })} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete fare rule?"
        description={`“${deleting?.name}” will be removed. Past bookings keep their original fares.`}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
