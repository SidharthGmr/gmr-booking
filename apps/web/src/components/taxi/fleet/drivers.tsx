'use client';

import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/taxi/ui';
import { formatDate, messageOf } from '@/components/taxi/format';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CreateFleetDriverModel, FleetDriverDto, UpdateFleetDriverModel } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const DRIVERS_KEY = ['FleetService.getDrivers'];

type FormState = { name: string; phone: string; licenseNumber: string; licenseExpiry: string; notes: string };
const EMPTY: FormState = { name: '', phone: '', licenseNumber: '', licenseExpiry: '', notes: '' };

/**
 * Employed drivers.
 *
 * They hold no account and never sign in: the office hands them a trip link, which is why
 * there is no password or email field anywhere on this screen.
 */
export default function FleetDriversScreen() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<FleetDriverDto | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);

  const drivers = useQuery({
    queryKey: DRIVERS_KEY,
    queryFn: async () => (await unitOfService.FleetService.getDrivers({ showAllRecords: true })).data.data,
  });

  const close = () => {
    setEditing(null);
    setIsAdding(false);
    setForm(EMPTY);
    setProblem(null);
  };

  const save = useMutation({
    mutationFn: async () => {
      const shared = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        licenseNumber: form.licenseNumber.trim(),
        licenseExpiry: form.licenseExpiry ? new Date(form.licenseExpiry) : null,
        notes: form.notes.trim() || undefined,
      };

      if (editing) return (await unitOfService.FleetService.updateDriver(editing.id, shared as UpdateFleetDriverModel)).data;
      return (await unitOfService.FleetService.createDriver(shared as CreateFleetDriverModel)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DRIVERS_KEY });
      queryClient.invalidateQueries({ queryKey: ['FleetService.getCars'] });
      close();
    },
    onError: (error: unknown) => setProblem(messageOf(error, 'The driver could not be saved. Please try again.')),
  });

  const setActive = useMutation({
    mutationFn: async (driver: FleetDriverDto) => (await unitOfService.FleetService.updateDriver(driver.id, { isActive: !driver.isActive })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: DRIVERS_KEY }),
    onError: (error: unknown) => setProblem(messageOf(error, 'The driver could not be updated.')),
  });

  const remove = useMutation({
    mutationFn: async (driver: FleetDriverDto) => (await unitOfService.FleetService.deleteDriver(driver.id)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: DRIVERS_KEY }),
    onError: (error: unknown) => setProblem(messageOf(error, 'The driver could not be removed.')),
  });

  const openEdit = (driver: FleetDriverDto) => {
    setEditing(driver);
    setIsAdding(false);
    setProblem(null);
    setForm({
      name: driver.name,
      phone: driver.phone,
      licenseNumber: driver.licenseNumber ?? '',
      licenseExpiry: driver.licenseExpiry ? new Date(driver.licenseExpiry).toISOString().slice(0, 10) : '',
      notes: driver.notes ?? '',
    });
  };

  const rows = drivers.data?.data ?? [];
  const isFormOpen = isAdding || editing !== null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fleet drivers"
        description="The drivers on the payroll. They work from a trip link sent to their phone, so they have no sign-in of their own."
        action={
          !isFormOpen ? (
            <Button
              onClick={() => {
                setIsAdding(true);
                setEditing(null);
                setForm(EMPTY);
                setProblem(null);
              }}
            >
              <Plus className="h-4 w-4" />
              Add a driver
            </Button>
          ) : undefined
        }
      />

      {isFormOpen && (
        <Card>
          <CardHeader
            title={editing ? `Edit ${editing.name}` : 'Add a driver'}
            action={
              <Button variant="ghost" size="sm" onClick={close} icon={<X className="h-4 w-4" />}>
                Cancel
              </Button>
            }
          />
          <CardBody>
            <form
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                setProblem(null);
                save.mutate();
              }}
            >
              <Field label="Name" required>
                <input
                  className={inputClass}
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  required
                  maxLength={120}
                />
              </Field>
              <Field label="Phone" required>
                <input
                  className={inputClass}
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  required
                  inputMode="tel"
                  maxLength={20}
                />
              </Field>
              <Field label="Licence number" required>
                <input
                  className={inputClass}
                  value={form.licenseNumber}
                  onChange={(event) => setForm({ ...form, licenseNumber: event.target.value })}
                  required
                  minLength={4}
                  maxLength={40}
                />
              </Field>
              <Field label="Licence expires">
                <input
                  className={inputClass}
                  type="date"
                  value={form.licenseExpiry}
                  onChange={(event) => setForm({ ...form, licenseExpiry: event.target.value })}
                />
              </Field>
              <Field label="Notes" className="sm:col-span-2">
                <textarea className={inputClass} rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
              </Field>

              {problem && <p className="sm:col-span-2 text-sm text-red-600">{problem}</p>}

              <div className="sm:col-span-2 flex gap-3">
                <Button type="submit" loading={save.isPending}>
                  {editing ? 'Save changes' : 'Add the driver'}
                </Button>
                <Button type="button" variant="secondary" onClick={close}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {!isFormOpen && problem && <p className="text-sm text-red-600">{problem}</p>}

      {drivers.isLoading && <LoadingState label="Loading drivers" />}
      {drivers.isError && <ErrorState onRetry={() => drivers.refetch()} />}

      {drivers.isSuccess && rows.length === 0 && <EmptyState title="No drivers yet" body="Add a driver before taking the first counter booking." />}

      {rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((driver) => (
            <Card key={driver.id}>
              <CardBody className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink-900">{driver.name}</p>
                    <p className="text-sm text-ink-500">{driver.phone}</p>
                  </div>
                  <Badge tone={driver.isActive ? 'green' : 'neutral'}>{driver.isActive ? 'On the roster' : 'Off the roster'}</Badge>
                </div>

                <dl className="space-y-1 text-sm text-ink-600">
                  <div className="flex justify-between gap-3">
                    <dt>Licence</dt>
                    <dd className="font-medium text-ink-900">{driver.licenseNumber ?? 'Not recorded'}</dd>
                  </div>
                  {driver.licenseExpiry && (
                    <div className="flex justify-between gap-3">
                      <dt>Expires</dt>
                      <dd className={driver.isLicenceExpired ? 'font-semibold text-red-600' : 'font-medium text-ink-900'}>
                        {formatDate(driver.licenseExpiry)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-3">
                    <dt>Usual car for</dt>
                    <dd className="font-medium text-ink-900">
                      {driver.defaultForCarCount} car{driver.defaultForCarCount === 1 ? '' : 's'}
                    </dd>
                  </div>
                </dl>

                {driver.isLicenceExpired && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                    This licence has expired. New bookings for this driver are refused until it is renewed.
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(driver)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" loading={setActive.isPending} onClick={() => setActive.mutate(driver)}>
                    {driver.isActive ? 'Take off the roster' : 'Put on the roster'}
                  </Button>
                  <Button size="sm" variant="ghost" loading={remove.isPending} onClick={() => remove.mutate(driver)}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

const inputClass =
  'w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-200';

function Field({ label, required, className, children }: { label: string; required?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block space-y-1.5 ${className ?? ''}`}>
      <span className="text-sm font-medium text-ink-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </label>
  );
}
