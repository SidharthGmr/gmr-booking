'use client';

import ConfirmBox from '@/components/common/confirm-box';
import FormDialog from '@/components/common/form-dialog';
import { SelectSearch } from '@/components/common/select-search';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { messageOf } from '@/components/taxi/format';
import { Badge, Button, EmptyState, ErrorState, LoadingState, Stat } from '@/components/taxi/ui';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { zodResolver } from '@/lib/zod-resolver';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CreateFleetCarModel, FleetCarDto, FleetCarFields, FleetDriverDto, UpdateFleetCarModel } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Armchair, CarFront, CircleCheckBig, CircleOff, Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FleetHero, StepTitle } from './fleet-ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const CARS_KEY = ['FleetService.getCars'];

/** RHF holds the model's own types; the selects hand their strings to Zod's coercions on submit. */
type FormValues = CreateFleetCarModel;

const EMPTY: FormValues = {
  registrationNumber: '',
  make: null,
  model: null,
  manufactureYear: null,
  color: null,
  seatingCapacity: undefined,
  defaultDriverId: null,
  notes: null,
};

/** The seat counts the counter actually books: sedan, hatchback+, Innova, tempo traveller. */
const SEAT_PICKS = [4, 5, 7, 12];

/**
 * The makes and models a fleet around here actually runs, so the counter picks instead of
 * typing ("Cryta" for Crysta was real). The dropdowns still take a typed value for anything
 * not listed - the field stays free text in the schema and the database.
 */
const CAR_CATALOG: Record<string, string[]> = {
  'Maruti Suzuki': ['Dzire', 'Ertiga', 'Eeco', 'Ciaz', 'Baleno', 'Celerio'],
  Toyota: ['Innova Crysta', 'Innova Hycross', 'Fortuner', 'Glanza', 'Camry', 'Etios'],
  Hyundai: ['Aura', 'Verna', 'Creta', 'Alcazar', 'Exter', 'i20'],
  Tata: ['Tigor', 'Nexon', 'Harrier', 'Safari', 'Altroz'],
  Mahindra: ['Bolero Neo', 'Scorpio-N', 'Marazzo', 'XUV700', 'XUV 3XO'],
  Kia: ['Carens', 'Seltos', 'Sonet'],
  Honda: ['Amaze', 'City', 'Elevate'],
  Renault: ['Triber', 'Kiger'],
  Skoda: ['Slavia', 'Kushaq'],
  Force: ['Traveller 3350', 'Traveller 4020', 'Urbania'],
};

/** The catalogue key matching a typed or stored make, however it was capitalised. */
const catalogMakeOf = (make: string | null | undefined): string | undefined =>
  Object.keys(CAR_CATALOG).find((name) => name.toLowerCase() === (make ?? '').trim().toLowerCase());

const selectClass =
  'flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:focus:ring-brand-400/30';

/**
 * The company's own cars.
 *
 * Deliberately separate from the Vehicles screen: those belong to partner drivers and are
 * quoted to the public, these are rented over the counter and never appear in a quote.
 *
 * Add/edit runs on the shared FormDialog shell with the same `FleetCarFields` Zod schema
 * the API validates, and Remove asks first - it is the one action here with no way back.
 */
export default function FleetCarsScreen() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<FleetCarDto | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<FleetCarDto | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver<FormValues>(FleetCarFields), defaultValues: EMPTY });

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
    form.reset(EMPTY);
    setProblem(null);
  };

  const save = useMutation({
    mutationFn: async (values: FormValues) => {
      if (editing) return (await unitOfService.FleetService.updateCar(editing.id, values as UpdateFleetCarModel)).data;
      return (await unitOfService.FleetService.createCar(values)).data;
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

  const openAdd = () => {
    setIsAdding(true);
    setEditing(null);
    setProblem(null);
    form.reset(EMPTY);
  };

  const openEdit = (car: FleetCarDto) => {
    setEditing(car);
    setIsAdding(false);
    setProblem(null);
    form.reset({
      registrationNumber: car.registrationNumber,
      make: car.make ?? null,
      model: car.model ?? null,
      manufactureYear: car.manufactureYear ?? null,
      color: car.color ?? null,
      seatingCapacity: car.seatingCapacity ?? undefined,
      defaultDriverId: car.defaultDriverId ?? null,
      notes: car.notes ?? null,
    });
  };

  const rows = cars.data?.data ?? [];
  const isFormOpen = isAdding || editing !== null;

  // The live preview in the dialog: the car exactly as the counter will see it.
  const makeValue = form.watch('make');
  const modelValue = form.watch('model');
  const regPreview = (form.watch('registrationNumber') ?? '').trim();
  const namePreview = [makeValue, modelValue].filter(Boolean).join(' ');
  const detailPreview = [form.watch('manufactureYear'), form.watch('color')].filter(Boolean).join(' · ');

  // The dropdowns offer the catalogue plus whatever this car already carries, so an older
  // record whose make or model is not listed still shows its own value instead of a blank.
  const makeOptions = useMemo(() => {
    const names = Object.keys(CAR_CATALOG);
    if (makeValue && !catalogMakeOf(makeValue)) names.unshift(makeValue);
    return names.map((name) => ({ label: name, value: name }));
  }, [makeValue]);

  const modelOptions = useMemo(() => {
    const key = catalogMakeOf(makeValue);
    const models = key ? [...CAR_CATALOG[key]] : [];
    if (modelValue && !models.some((m) => m.toLowerCase() === modelValue.toLowerCase())) models.unshift(modelValue);
    return models.map((model) => ({ label: model, value: model }));
  }, [makeValue, modelValue]);

  const inService = rows.filter((c) => c.isActive).length;
  const offRoad = rows.length - inService;
  const withDriver = rows.filter((c) => c.defaultDriverId != null).length;

  return (
    <div className="space-y-6">
      <FleetHero
        overline="Own fleet"
        title="Fleet cars"
        description="The cars the company owns. These are rented at the counter and never appear in a public quote."
        icon={<CarFront className="h-36 w-36" strokeWidth={1} />}
        action={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add a car
          </Button>
        }
      />

      {rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Fleet size" value={rows.length} tone="ink" icon={<CarFront className="h-5 w-5" />} hint="Company cars" />
          <Stat label="In service" value={inService} tone="green" icon={<CircleCheckBig className="h-5 w-5" />} hint="Bookable at the counter" />
          <Stat
            label="Off the road"
            value={offRoad}
            tone="amber"
            icon={<CircleOff className="h-5 w-5" />}
            hint={offRoad > 0 ? 'Not taking bookings' : 'Everything is running'}
          />
          <Stat label="With a usual driver" value={withDriver} tone="brand" icon={<UserRound className="h-5 w-5" />} hint="Default driver set" />
        </div>
      )}

      {!isFormOpen && problem && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive" role="alert">
          {problem}
        </p>
      )}

      {cars.isLoading && <LoadingState label="Loading the fleet" />}
      {cars.isError && <ErrorState onRetry={() => cars.refetch()} />}

      {cars.isSuccess && rows.length === 0 && <EmptyState title="No cars yet" body="Add the first company car to start taking counter bookings." />}

      {rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((car) => (
            <div
              key={car.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-card shadow-card transition-all duration-300 motion-safe:hover:-translate-y-0.5 hover:border-ink-200/80 hover:shadow-lift"
            >
              {/* The accent line reads the car's standing at a glance. */}
              <span aria-hidden className={`h-1 w-full ${car.isActive ? 'bg-gradient-to-r from-brand-400 to-brand-500' : 'bg-ink-200'}`} />
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${car.isActive ? 'bg-ink-900 text-brand-300' : 'bg-ink-100 text-ink-400'}`}
                    >
                      <CarFront className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="mb-0 inline-flex max-w-full items-center rounded-md border border-ink-900/20 bg-brand-300/70 px-2 py-0.5 font-mono text-sm font-bold tracking-wide text-ink-900">
                        <span className="truncate">{car.registrationNumber}</span>
                      </p>
                      <p className="mb-0 mt-1 truncate text-sm text-ink-500">{[car.make, car.model].filter(Boolean).join(' ') || 'Details not recorded'}</p>
                    </div>
                  </div>
                  <Badge tone={car.isActive ? 'green' : 'neutral'}>{car.isActive ? 'In service' : 'Off the road'}</Badge>
                </div>

                <dl className="space-y-1.5 text-sm text-ink-600">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-1.5">
                      <UserRound aria-hidden className="h-3.5 w-3.5 text-ink-400" />
                      Usual driver
                    </dt>
                    <dd className="mb-0 font-medium text-ink-900">{car.defaultDriverName ?? 'Not set'}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-1.5">
                      <Armchair aria-hidden className="h-3.5 w-3.5 text-ink-400" />
                      Seats
                    </dt>
                    <dd className="mb-0 font-medium text-ink-900">{car.seatingCapacity ?? '—'}</dd>
                  </div>
                </dl>

                <div className="mt-auto flex flex-wrap gap-2 border-t border-ink-100 pt-3">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(car)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" loading={setActive.isPending} onClick={() => setActive.mutate(car)}>
                    {car.isActive ? 'Take off the road' : 'Put in service'}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setRemoving(car)}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <FormDialog
        open={isFormOpen}
        icon={<CarFront className="h-4 w-4" />}
        title={editing ? `Edit ${editing.registrationNumber}` : 'Add a car'}
        form={form}
        onSubmit={form.handleSubmit((values) => {
          setProblem(null);
          save.mutate(values);
        })}
        onClose={close}
        isSaving={save.isPending}
        submitLabel={editing ? 'Save changes' : 'Add the car'}
        discardBody="This car has unsaved changes. Closing now will lose them."
        contentClassName="sm:max-w-2xl"
      >
        {/* The car as the counter will see it, kept live while the form is typed. */}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-ink-900 via-ink-800 to-ink-950 p-4 ring-1 ring-inset ring-white/10">
          <div aria-hidden className="pointer-events-none absolute -right-8 -top-12 h-28 w-28 rounded-full bg-brand-400/25 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-6 -right-2 text-white/[0.07]">
            <CarFront className="h-20 w-20" strokeWidth={1} />
          </div>
          <div className="relative flex items-center gap-3">
            <span
              className={`inline-flex items-center rounded-md border border-ink-900/20 px-2.5 py-1 font-mono text-sm font-bold tracking-widest text-ink-900 ${
                regPreview ? 'bg-brand-300' : 'bg-brand-300/40'
              }`}
            >
              {regPreview || 'KA01AB1234'}
            </span>
            <div className="min-w-0">
              <p className="mb-0 truncate text-sm font-semibold text-white">{namePreview || 'Make & model'}</p>
              <p className="mb-0 text-xs text-ink-400">{detailPreview || 'Year · colour'}</p>
            </div>
          </div>
        </div>

        {/* 1 · Identity */}
        <section className="space-y-4">
          <StepTitle step={1} title="Identity" hint="What is written on the car itself" />
          <FormField
            control={form.control}
            name="registrationNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Registration number *</FormLabel>
                <FormControl>
                  <Input
                    autoFocus
                    placeholder="KA01AB1234"
                    maxLength={20}
                    className="font-mono font-semibold tracking-widest"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="make"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Make</FormLabel>
                  <SelectSearch
                    items={makeOptions}
                    placeholder="Pick the make"
                    value={field.value ?? ''}
                    containerName="fleet-car-make"
                    buttonClass="h-10 rounded-lg border-input bg-background font-normal"
                    onChange={(selected) => {
                      const next = String(selected);
                      field.onChange(next);
                      // A model from another make makes no sense: clear it when it no longer fits.
                      const key = catalogMakeOf(next);
                      const current = form.getValues('model');
                      if (current && !(key ? CAR_CATALOG[key] : []).some((m) => m.toLowerCase() === current.toLowerCase())) {
                        form.setValue('model', null, { shouldDirty: true });
                      }
                    }}
                    addComponent={<span className="hidden" />}
                    newRecordValue={(term) => {
                      if (term?.trim()) field.onChange(term.trim());
                    }}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="model"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Model</FormLabel>
                  <SelectSearch
                    items={modelOptions}
                    placeholder={catalogMakeOf(makeValue) ? 'Pick the model' : makeValue ? 'Type the model' : 'Pick the make first'}
                    value={field.value ?? ''}
                    containerName="fleet-car-model"
                    buttonClass="h-10 rounded-lg border-input bg-background font-normal"
                    onChange={(selected) => field.onChange(String(selected))}
                    addComponent={<span className="hidden" />}
                    newRecordValue={(term) => {
                      if (term?.trim()) field.onChange(term.trim());
                    }}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="manufactureYear"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Year</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1950}
                      max={new Date().getFullYear() + 1}
                      placeholder={String(new Date().getFullYear())}
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(e.target.value === '' ? null : e.target.value)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Colour</FormLabel>
                  <FormControl>
                    <Input placeholder="White" maxLength={40} {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        {/* 2 · Capacity & driver */}
        <section className="space-y-4 border-t border-ink-100 pt-5">
          <StepTitle step={2} title="Capacity & driver" hint="How many it seats, and who usually drives it" />
          <FormField
            control={form.control}
            name="seatingCapacity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Seats</FormLabel>
                <div className="flex items-center gap-2">
                  {SEAT_PICKS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => field.onChange(n)}
                      className={`h-10 w-12 rounded-lg border text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        Number(field.value) === n ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-card text-ink-700 hover:border-ink-300'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <div className="w-28">
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={60}
                        placeholder="Other"
                        {...field}
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(e.target.value === '' ? undefined : e.target.value)}
                      />
                    </FormControl>
                  </div>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="defaultDriverId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Default driver</FormLabel>
                <FormControl>
                  <select
                    className={selectClass}
                    value={field.value != null ? String(field.value) : ''}
                    onChange={(e) => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                  >
                    <option value="">No usual driver</option>
                    {(drivers.data?.data ?? []).map((driver: FleetDriverDto) => (
                      <option key={driver.id} value={driver.id}>
                        {driver.name}
                      </option>
                    ))}
                  </select>
                </FormControl>
                <p className="mb-0 text-xs text-ink-500">Pre-filled on every booking for this car. The counter can still pick someone else.</p>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        {/* 3 · Notes */}
        <section className="space-y-4 border-t border-ink-100 pt-5">
          <StepTitle step={3} title="Notes" hint="Anything the office should know about this car" />
          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea rows={2} maxLength={1000} placeholder="Serviced in November. AC weak on long climbs." {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {problem && (
            <p className="mb-0 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive" role="alert">
              {problem}
            </p>
          )}
        </section>
      </FormDialog>

      <ConfirmBox
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        onSubmit={() => {
          if (removing) remove.mutate(removing);
          setRemoving(null);
        }}
        heading="Remove this car?"
        bodyText={`${removing?.registrationNumber ?? 'This car'} will be taken out of the fleet entirely. To pause it instead, use "Take off the road".`}
        noButtonText="Keep the car"
        yesButtonText="Remove"
        variant="danger"
      />
    </div>
  );
}
