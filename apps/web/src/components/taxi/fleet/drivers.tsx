'use client';

import ConfirmBox from '@/components/common/confirm-box';
import FormDialog from '@/components/common/form-dialog';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, messageOf } from '@/components/taxi/format';
import { Avatar, Badge, Button, EmptyState, ErrorState, LoadingState, Stat } from '@/components/taxi/ui';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { zodResolver } from '@/lib/zod-resolver';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CreateFleetDriverModel, FleetDriverDto, FleetDriverFields, UpdateFleetDriverModel } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, CarFront, Pencil, Phone, Plus, ShieldAlert, Trash2, UserRound, UserRoundCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FleetHero } from './fleet-ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const DRIVERS_KEY = ['FleetService.getDrivers'];

/** RHF holds the model's own types; the date input hands its string to Zod on submit. */
type FormValues = CreateFleetDriverModel;

const EMPTY: FormValues = { name: '', phone: '', licenseNumber: '', licenseExpiry: null, notes: null };

/**
 * Employed drivers.
 *
 * They hold no account and never sign in: the office hands them a trip link, which is why
 * there is no password or email field anywhere on this screen.
 *
 * Add/edit runs on the shared FormDialog shell with the same `FleetDriverFields` Zod schema
 * the API validates, and Remove asks first - it is the one action here with no way back.
 */
export default function FleetDriversScreen() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<FleetDriverDto | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<FleetDriverDto | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver<FormValues>(FleetDriverFields), defaultValues: EMPTY });

  const drivers = useQuery({
    queryKey: DRIVERS_KEY,
    queryFn: async () => (await unitOfService.FleetService.getDrivers({ showAllRecords: true })).data.data,
  });

  const close = () => {
    setEditing(null);
    setIsAdding(false);
    form.reset(EMPTY);
    setProblem(null);
  };

  const save = useMutation({
    mutationFn: async (values: FormValues) => {
      // Zod has already trimmed and nulled; only the date string becomes a Date here.
      const shared = { ...values, licenseExpiry: values.licenseExpiry ? new Date(values.licenseExpiry) : null };
      if (editing) return (await unitOfService.FleetService.updateDriver(editing.id, shared as UpdateFleetDriverModel)).data;
      return (await unitOfService.FleetService.createDriver(shared)).data;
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

  const openAdd = () => {
    setIsAdding(true);
    setEditing(null);
    setProblem(null);
    form.reset(EMPTY);
  };

  const openEdit = (driver: FleetDriverDto) => {
    setEditing(driver);
    setIsAdding(false);
    setProblem(null);
    form.reset({
      name: driver.name,
      phone: driver.phone,
      licenseNumber: driver.licenseNumber ?? '',
      licenseExpiry: driver.licenseExpiry ? new Date(driver.licenseExpiry).toISOString().slice(0, 10) : null,
      notes: driver.notes ?? null,
    });
  };

  const rows = drivers.data?.data ?? [];
  const isFormOpen = isAdding || editing !== null;

  const onRoster = rows.filter((d) => d.isActive).length;
  const expired = rows.filter((d) => d.isLicenceExpired).length;
  const carsCovered = rows.reduce((sum, d) => sum + d.defaultForCarCount, 0);

  return (
    <div className="space-y-6">
      <FleetHero
        overline="Own fleet"
        title="Fleet drivers"
        description="The drivers on the payroll. They work from a trip link sent to their phone, so they have no sign-in of their own."
        icon={<UserRound className="h-36 w-36" strokeWidth={1} />}
        action={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add a driver
          </Button>
        }
      />

      {rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Drivers" value={rows.length} tone="ink" icon={<Users className="h-5 w-5" />} hint="On the payroll" />
          <Stat label="On the roster" value={onRoster} tone="green" icon={<UserRoundCheck className="h-5 w-5" />} hint="Available for bookings" />
          <Stat
            label="Expired licences"
            value={expired}
            tone="amber"
            icon={<ShieldAlert className="h-5 w-5" />}
            hint={expired > 0 ? 'New bookings refused' : 'All licences valid'}
          />
          <Stat label="Usual car for" value={carsCovered} tone="brand" icon={<CarFront className="h-5 w-5" />} hint="Default assignments" />
        </div>
      )}

      {!isFormOpen && problem && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive" role="alert">
          {problem}
        </p>
      )}

      {drivers.isLoading && <LoadingState label="Loading drivers" />}
      {drivers.isError && <ErrorState onRetry={() => drivers.refetch()} />}

      {drivers.isSuccess && rows.length === 0 && <EmptyState title="No drivers yet" body="Add a driver before taking the first counter booking." />}

      {rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((driver) => (
            <div
              key={driver.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-card shadow-card transition-all duration-300 motion-safe:hover:-translate-y-0.5 hover:border-ink-200/80 hover:shadow-lift"
            >
              {/* The accent line reads the driver's standing at a glance. */}
              <span
                aria-hidden
                className={`h-1 w-full ${driver.isLicenceExpired ? 'bg-destructive/70' : driver.isActive ? 'bg-gradient-to-r from-brand-400 to-brand-500' : 'bg-ink-200'}`}
              />
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={driver.name} className={driver.isActive ? '' : 'bg-ink-200 text-ink-500'} />
                    <div className="min-w-0">
                      <p className="mb-0 truncate font-semibold text-ink-900">{driver.name}</p>
                      <p className="mb-0 flex items-center gap-1 text-sm text-ink-500">
                        <Phone aria-hidden className="h-3 w-3" />
                        {driver.phone}
                      </p>
                    </div>
                  </div>
                  <Badge tone={driver.isActive ? 'green' : 'neutral'}>{driver.isActive ? 'On the roster' : 'Off the roster'}</Badge>
                </div>

                <dl className="space-y-1.5 text-sm text-ink-600">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-1.5">
                      <BadgeCheck aria-hidden className="h-3.5 w-3.5 text-ink-400" />
                      Licence
                    </dt>
                    <dd className="mb-0 font-mono text-xs font-semibold text-ink-900">{driver.licenseNumber ?? 'Not recorded'}</dd>
                  </div>
                  {driver.licenseExpiry && (
                    <div className="flex items-center justify-between gap-3">
                      <dt>Expires</dt>
                      <dd className={`mb-0 ${driver.isLicenceExpired ? 'font-semibold text-destructive' : 'font-medium text-ink-900'}`}>
                        {formatDate(driver.licenseExpiry)}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <dt>Usual car for</dt>
                    <dd className="mb-0 font-medium text-ink-900">
                      {driver.defaultForCarCount} car{driver.defaultForCarCount === 1 ? '' : 's'}
                    </dd>
                  </div>
                </dl>

                {driver.isLicenceExpired && (
                  <p className="mb-0 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    <ShieldAlert aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    This licence has expired. New bookings for this driver are refused until it is renewed.
                  </p>
                )}

                <div className="mt-auto flex flex-wrap gap-2 border-t border-ink-100 pt-3">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(driver)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" loading={setActive.isPending} onClick={() => setActive.mutate(driver)}>
                    {driver.isActive ? 'Take off the roster' : 'Put on the roster'}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setRemoving(driver)}>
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
        icon={<UserRound className="h-4 w-4" />}
        title={editing ? `Edit ${editing.name}` : 'Add a driver'}
        form={form}
        onSubmit={form.handleSubmit((values) => {
          setProblem(null);
          save.mutate(values);
        })}
        onClose={close}
        isSaving={save.isPending}
        submitLabel={editing ? 'Save changes' : 'Add the driver'}
        discardBody="This driver has unsaved changes. Closing now will lose them."
        contentClassName="sm:max-w-xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name *</FormLabel>
                <FormControl>
                  <Input autoFocus maxLength={100} {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone *</FormLabel>
                <FormControl>
                  <Input type="tel" maxLength={20} {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="licenseNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Licence number *</FormLabel>
                <FormControl>
                  <Input maxLength={40} {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="licenseExpiry"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Licence expires</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={typeof field.value === 'string' ? field.value : ''} onChange={(e) => field.onChange(e.target.value || null)} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea rows={2} maxLength={1000} {...field} value={field.value ?? ''} />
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
      </FormDialog>

      <ConfirmBox
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        onSubmit={() => {
          if (removing) remove.mutate(removing);
          setRemoving(null);
        }}
        heading="Remove this driver?"
        bodyText={`${removing?.name ?? 'This driver'} will be taken out of the fleet entirely. To pause them instead, use "Take off the roster".`}
        noButtonText="Keep the driver"
        yesButtonText="Remove"
        variant="danger"
      />
    </div>
  );
}
