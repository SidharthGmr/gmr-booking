'use client';

import { container } from '@/config/ioc';
import { CAB_COLORS, VEHICLE_CATALOG } from '@/data/vehicle-catalog';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { VehicleStatusEnum, type DriverVehicleModel, type VehicleDto } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Car, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

function Field({
  id,
  label,
  value,
  onChange,
  required,
  placeholder,
  type = 'text',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  type?: string;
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
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  hint,
  swatch,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  disabled?: boolean;
  hint?: string;
  /** Colour to preview beside the label - the one thing a native <option> cannot show. */
  swatch?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-ink-800">
        {label}
        {swatch ? (
          <span aria-hidden className="inline-block h-3.5 w-3.5 rounded-full border border-ink-200" style={{ backgroundColor: swatch }} />
        ) : null}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm text-ink-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-400"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
    </div>
  );
}

function AddVehicleForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [vehicleTypeId, setVehicleTypeId] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Through the driver portal, not the admin listing: a DRIVER token gets 403 from
  // /vehicleTypes, which is exactly what left this picker empty once before.
  const types = useQuery({
    queryKey: ['DriverPortalService.getVehicleTypes'],
    queryFn: async () => (await unitOfService.DriverPortalService.getVehicleTypes()).data.data ?? [],
    staleTime: 5 * 60_000,
  });

  const add = useMutation({
    mutationFn: async () => {
      const payload: DriverVehicleModel = {
        registrationNumber: registrationNumber.trim(),
        vehicleTypeId: Number(vehicleTypeId),
        make: make.trim() || null,
        model: model.trim() || null,
        color: color.trim() || null,
      };
      return unitOfService.DriverPortalService.addVehicle(payload);
    },
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['driver-vehicles'] });
      onDone();
    },
    // The duplicate-plate 409 lands here, and its message is already the right one.
    onError: (err: unknown) => setError(apiMessage(err, 'We could not add that cab.')),
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    add.mutate();
  };

  return (
    <Card>
      <CardHeader title="Add a cab" description="The cab is registered to you; an administrator sets its class availability." />
      <CardBody>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field
            id="registration"
            label="Registration number"
            value={registrationNumber}
            onChange={setRegistrationNumber}
            required
            placeholder="MH12AB1234"
          />

          <div>
            <label htmlFor="vehicle-type" className="mb-1.5 block text-sm font-semibold text-ink-800">
              Cab class <span className="text-red-600">*</span>
            </label>
            <select
              id="vehicle-type"
              required
              value={vehicleTypeId}
              onChange={(event) => setVehicleTypeId(event.target.value)}
              className="h-11 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm text-ink-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
            >
              <option value="">Choose a class</option>
              {(types.data ?? []).map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-ink-500">This decides which ride requests you are offered.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              id="make"
              label="Company"
              value={make}
              onChange={(next) => {
                setMake(next);
                // The old model belongs to the old company; keeping it would save
                // nonsense like a Hyundai Dzire.
                setModel('');
              }}
              options={VEHICLE_CATALOG.map((entry) => entry.name)}
              placeholder="Choose a company"
            />
            <SelectField
              id="model"
              label="Model"
              value={model}
              onChange={setModel}
              options={VEHICLE_CATALOG.find((entry) => entry.name === make)?.models ?? []}
              placeholder={make ? 'Choose a model' : 'Company first'}
              disabled={!make}
            />
            <SelectField
              id="color"
              label="Colour"
              value={color}
              onChange={setColor}
              options={CAB_COLORS.map((entry) => entry.name)}
              placeholder="Choose a colour"
              swatch={CAB_COLORS.find((entry) => entry.name === color)?.hex}
            />
          </div>

          {error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button type="submit" loading={add.isPending} disabled={!registrationNumber.trim() || !vehicleTypeId}>
              Add cab
            </Button>
            <Button type="button" variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function VehicleCard({ vehicle }: { vehicle: VehicleDto }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['driver-vehicles'] });

  const activate = useMutation({
    mutationFn: async () => unitOfService.DriverPortalService.activateVehicle(vehicle.id),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (err: unknown) => setError(apiMessage(err, 'We could not switch to that cab.')),
  });

  const remove = useMutation({
    mutationFn: async () => unitOfService.DriverPortalService.removeVehicle(vehicle.id),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (err: unknown) => setError(apiMessage(err, 'We could not remove that cab.')),
  });

  return (
    <Card className="p-5">
      <div className="flex items-start gap-4">
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-ink-600">
          <Car className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono font-bold text-ink-900">{vehicle.registrationNumber}</p>
            {vehicle.isActiveForDriver ? (
              <Badge tone="brand" dot>
                Driving this
              </Badge>
            ) : null}
            {vehicle.status !== VehicleStatusEnum.Active ? <Badge tone="amber">{vehicle.status}</Badge> : null}
          </div>
          <p className="mt-0.5 truncate text-sm text-ink-500">
            {[vehicle.make, vehicle.model, vehicle.color].filter(Boolean).join(' ') || 'No details added'}
          </p>
          <p className="mt-0.5 text-xs text-ink-500">{vehicle.vehicleType?.name ?? 'Class not set'}</p>
        </div>
      </div>

      {error ? (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex gap-2">
        {!vehicle.isActiveForDriver ? (
          <Button
            size="sm"
            variant="secondary"
            icon={<CheckCircle2 className="h-4 w-4" />}
            loading={activate.isPending}
            onClick={() => activate.mutate()}
          >
            Drive this one
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          className="text-red-600 hover:bg-red-50 hover:text-red-700"
          icon={<Trash2 className="h-4 w-4" />}
          loading={remove.isPending}
          onClick={() => remove.mutate()}
        >
          Remove
        </Button>
      </div>
    </Card>
  );
}

export function DriverVehiclesScreen() {
  const [adding, setAdding] = useState(false);

  const vehicles = useQuery({
    queryKey: ['driver-vehicles'],
    queryFn: async () => (await unitOfService.DriverPortalService.getVehicles()).data.data ?? [],
  });

  return (
    <>
      <PageHeader
        title="My vehicles"
        description="The cabs on your record. The one you are driving decides which requests you are shown."
        action={
          !adding ? (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>
              Add a cab
            </Button>
          ) : null
        }
      />

      {adding ? (
        <div className="mb-6">
          <AddVehicleForm onDone={() => setAdding(false)} />
        </div>
      ) : null}

      {vehicles.isLoading ? (
        <Card>
          <LoadingState label="Loading your garage" />
        </Card>
      ) : vehicles.isError ? (
        <Card>
          <ErrorState onRetry={() => void vehicles.refetch()} />
        </Card>
      ) : (vehicles.data?.length ?? 0) === 0 ? (
        <Card>
          <EmptyState
            title="No cabs yet"
            body="Add the cab you drive. Your first one becomes your active cab automatically, and that is what decides the requests you see."
            action={<Button onClick={() => setAdding(true)}>Add a cab</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(vehicles.data ?? []).map((vehicle) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} />
          ))}
        </div>
      )}
    </>
  );
}
