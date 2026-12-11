'use client';

import { messageOf } from '@/components/taxi/format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/taxi/ui';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CreateFleetCarModel, FleetCarDto, FleetDriverDto, UpdateFleetCarModel } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const CARS_KEY = ['FleetService.getCars'];

type FormState = {
  registrationNumber: string;
  make: string;
  model: string;
  seatingCapacity: string;
  defaultDriverId: string;
  notes: string;
};

const EMPTY: FormState = { registrationNumber: '', make: '', model: '', seatingCapacity: '', defaultDriverId: '', notes: '' };

/**
 * The company's own cars.
 *
 * Deliberately separate from the Vehicles screen: those belong to partner drivers and are
 * quoted to the public, these are rented over the counter and never appear in a quote.
 */
export default function FleetCarsScreen() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<FleetCarDto | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);

  const cars = useQuery({
    queryKey: CARS_KEY,
    queryFn: async () => (await unitOfService.FleetService.getCars({ showAllRecords: true })).data.data,
  });

  const drivers = useQuery({
    queryKey: ['FleetService.getDrivers', 'options'],
    queryFn: async () => (await unitOfService.FleetService.getDrivers({ showAllRecords: true, isActive: true })).data.data,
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
        make: form.make.trim() || undefined,
        model: form.model.trim() || undefined,
        seatingCapacity: form.seatingCapacity ? Number(form.seatingCapacity) : undefined,
        defaultDriverId: form.defaultDriverId ? Number(form.defaultDriverId) : null,
        notes: form.notes.trim() || undefined,
      };

      if (editing) {
        const model: UpdateFleetCarModel = { ...shared, registrationNumber: form.registrationNumber.trim() };
        return (await unitOfService.FleetService.updateCar(editing.id, model)).data;
      }

      const model: CreateFleetCarModel = { ...shared, registrationNumber: form.registrationNumber.trim() };
      return (await unitOfService.FleetService.createCar(model)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CARS_KEY });
      close();
    },
    // The API's own wording is shown here on purpose: "That registration already exists"
    // is more use to the person at the counter than a generic failure.
    onError: (error: unknown) => setProblem(messageOf(error, 'The car could not be saved. Please try again.')),
  });

  const setActive = useMutation({
    mutationFn: async (car: FleetCarDto) => (await unitOfService.FleetService.updateCar(car.id, { isActive: !car.isActive })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CARS_KEY }),
    onError: (error: unknown) => setProblem(messageOf(error, 'The car could not be updated.')),
  });

  const remove = useMutation({
    mutationFn: async (car: FleetCarDto) => (await unitOfService.FleetService.deleteCar(car.id)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CARS_KEY }),
    onError: (error: unknown) => setProblem(messageOf(error, 'The car could not be removed.')),
  });

  const openEdit = (car: FleetCarDto) => {
    setEditing(car);
    setIsAdding(false);
    setProblem(null);
    setForm({
      registrationNumber: car.registrationNumber,
      make: car.make ?? '',
      model: car.model ?? '',
      seatingCapacity: car.seatingCapacity ? String(car.seatingCapacity) : '',
      defaultDriverId: car.defaultDriverId ? String(car.defaultDriverId) : '',
      notes: car.notes ?? '',
    });
  };

  const rows = cars.data?.data ?? [];
  const isFormOpen = isAdding || editing !== null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fleet cars"
        description="The cars the company owns. These are rented at the counter and never appear in a public quote."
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
              Add a car
            </Button>
          ) : undefined
        }
      />

      {isFormOpen && (
        <Card>
          <CardHeader
            title={editing ? `Edit ${editing.registrationNumber}` : 'Add a car'}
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
              <Field label="Registration number" required>
                <input
                  className={inputClass}
                  value={form.registrationNumber}
                  onChange={(event) => setForm({ ...form, registrationNumber: event.target.value.toUpperCase() })}
                  placeholder="KA01AB1234"
                  required
                  maxLength={20}
                />
              </Field>
              <Field label="Default driver">
                <select
                  className={inputClass}
                  value={form.defaultDriverId}
                  onChange={(event) => setForm({ ...form, defaultDriverId: event.target.value })}
                >
                  <option value="">No usual driver</option>
                  {(drivers.data?.data ?? []).map((driver: FleetDriverDto) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Make">
                <input
                  className={inputClass}
                  value={form.make}
                  onChange={(event) => setForm({ ...form, make: event.target.value })}
                  placeholder="Toyota"
                />
              </Field>
              <Field label="Model">
                <input
                  className={inputClass}
                  value={form.model}
                  onChange={(event) => setForm({ ...form, model: event.target.value })}
                  placeholder="Innova"
                />
              </Field>
              <Field label="Seats">
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  max={60}
                  value={form.seatingCapacity}
                  onChange={(event) => setForm({ ...form, seatingCapacity: event.target.value })}
                />
              </Field>
              <Field label="Notes" className="sm:col-span-2">
                <textarea className={inputClass} rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
              </Field>

              {problem && <p className="sm:col-span-2 text-sm text-red-600">{problem}</p>}

              <div className="sm:col-span-2 flex gap-3">
                <Button type="submit" loading={save.isPending}>
                  {editing ? 'Save changes' : 'Add the car'}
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

      {cars.isLoading && <LoadingState label="Loading the fleet" />}
      {cars.isError && <ErrorState onRetry={() => cars.refetch()} />}

      {cars.isSuccess && rows.length === 0 && <EmptyState title="No cars yet" body="Add the first company car to start taking counter bookings." />}

      {rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((car) => (
            <Card key={car.id}>
              <CardBody className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink-900">{car.registrationNumber}</p>
                    <p className="text-sm text-ink-500">{[car.make, car.model].filter(Boolean).join(' ') || 'Details not recorded'}</p>
                  </div>
                  <Badge tone={car.isActive ? 'green' : 'neutral'}>{car.isActive ? 'In service' : 'Off the road'}</Badge>
                </div>

                <dl className="space-y-1 text-sm text-ink-600">
                  <div className="flex justify-between">
                    <dt>Usual driver</dt>
                    <dd className="font-medium text-ink-900">{car.defaultDriverName ?? 'Not set'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Seats</dt>
                    <dd className="font-medium text-ink-900">{car.seatingCapacity ?? '—'}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(car)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" loading={setActive.isPending} onClick={() => setActive.mutate(car)}>
                    {car.isActive ? 'Take off the road' : 'Put in service'}
                  </Button>
                  <Button size="sm" variant="ghost" loading={remove.isPending} onClick={() => remove.mutate(car)}>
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
