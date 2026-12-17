'use client';
import { SingleImageUpload } from '@/components/common/admin-media/single-image-upload';
import FormDialog from '@/components/common/form-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { CAB_COLORS, VEHICLE_CATALOG } from '@/data/vehicle-catalog';
import { TYPES } from '@/config/types';
import { useGetDriverOptions } from '@/hooks/service-hooks/useDriverService';
import { useCreateVehicle, useGetVehicleById, useUpdateVehicle } from '@/hooks/service-hooks/useVehicleService';
import { useGetAllVehicleTypes } from '@/hooks/service-hooks/useVehicleTypeService';
import { cn } from '@/lib/utils';
import { zodResolver } from '@/lib/zod-resolver';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import {
  CreateVehicleModel,
  FUEL_TYPE_LABELS,
  FuelType,
  FuelTypeEnum,
  VEHICLE_STATUS_LABELS,
  VehicleDto,
  VehicleStatus,
  VehicleStatusEnum,
  vehicleFields,
} from '@cms/types';
import { Car, ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

interface ManageVehicleProps {
  id?: number;
  isOpen: boolean;
  onClose: (refresh: boolean) => void;
}

const NOT_SET = '__not_set__';

/** The stored value, as a choice: an off-catalog value typed before the catalog existed
 *  stays selectable instead of being silently blanked by a list that lacks it. */
const withCurrent = (options: string[], current?: string | null): string[] =>
  current && current !== '' && !options.includes(current) ? [current, ...options] : options;

const DEFAULT_VALUES: CreateVehicleModel = {
  registrationNumber: '',
  vehicleTypeId: 0,
  driverId: null,
  make: '',
  model: '',
  manufactureYear: null,
  color: '',
  seatingCapacity: 4,
  fuelType: FuelTypeEnum.Petrol,
  insuranceExpiry: '',
  fitnessExpiry: '',
  permitExpiry: '',
  pucExpiry: '',
  odometerKm: null,
  imageUrl: '',
  status: VehicleStatusEnum.Active,
  notes: '',
};

/** `<input type="date">` wants `yyyy-MM-dd` in local time; `toISOString()` would shift the day. */
const toDateInput = (value: Date | string | null | undefined): string => {
  if (!value) return '';
  const date = new Date(value);
  if (isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const FUEL_VALUES = Object.values(FuelTypeEnum) as FuelType[];
const STATUS_VALUES = Object.values(VehicleStatusEnum) as VehicleStatus[];

/** The four expiry dates, which only differ by field name and label. */
const PAPER_FIELDS = [
  { name: 'insuranceExpiry', label: 'Insurance expiry' },
  { name: 'fitnessExpiry', label: 'Fitness expiry' },
  { name: 'permitExpiry', label: 'Permit expiry' },
  { name: 'pucExpiry', label: 'PUC expiry' },
] as const;

export default function ManageVehicle({ id, isOpen, onClose }: ManageVehicleProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const isEdit = !!id && id > 0;

  const [moreOpen, setMoreOpen] = useState(false);

  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  const getVehicle = useGetVehicleById(id ?? 0, isEdit);
  const vehicleTypes = useGetAllVehicleTypes({ showAllRecords: true });
  const driverOptions = useGetDriverOptions();

  const classes = vehicleTypes.data?.data?.data?.data ?? [];
  const drivers = driverOptions.data?.data?.data ?? [];

  const form = useForm<CreateVehicleModel>({
    resolver: zodResolver(vehicleFields),
    defaultValues: DEFAULT_VALUES,
  });
  const { reset } = form;

  const fill = (data: VehicleDto) => {
    reset({
      registrationNumber: data.registrationNumber,
      vehicleTypeId: data.vehicleTypeId,
      driverId: data.driverId ?? null,
      make: data.make ?? '',
      model: data.model ?? '',
      manufactureYear: data.manufactureYear ?? null,
      color: data.color ?? '',
      seatingCapacity: data.seatingCapacity,
      fuelType: data.fuelType,
      insuranceExpiry: toDateInput(data.insuranceExpiry),
      fitnessExpiry: toDateInput(data.fitnessExpiry),
      permitExpiry: toDateInput(data.permitExpiry),
      pucExpiry: toDateInput(data.pucExpiry),
      odometerKm: data.odometerKm ?? null,
      imageUrl: data.imageUrl ?? '',
      status: data.status,
      notes: data.notes ?? '',
    });
  };

  useEffect(() => {
    if (getVehicle.status === 'success' && getVehicle.data?.data.data) {
      fill(getVehicle.data.data.data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getVehicle.status, getVehicle.data?.data?.data]);

  // A new cab inherits the seat count of the class picked, which is right far more often than
  // the default of four — but only on create, so an edit never silently rewrites a real figure.
  const vehicleTypeId = form.watch('vehicleTypeId');
  useEffect(() => {
    if (isEdit || !vehicleTypeId) return;
    const picked = classes.find((item) => item.id === vehicleTypeId);
    if (picked) form.setValue('seatingCapacity', picked.passengerCapacity, { shouldDirty: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleTypeId, isEdit]);

  const isSaving = createVehicle.isPending || updateVehicle.isPending;

  const save = async (model: CreateVehicleModel) => {
    const response = isEdit ? await updateVehicle.mutateAsync({ id: id!, model }) : await createVehicle.mutateAsync(model);

    if (response && (response.status === 200 || response.status === 201) && response.data.data) {
      toast({ variant: 'success', title: `${response.data.data.registrationNumber} ${isEdit ? 'updated' : 'added to the fleet'}` });
      reset(model);
      onClose(true);
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not save', description: <span>{error}</span> });
    }
  };

  const submit = form.handleSubmit(
    (model) => save(model),
    (errors) => {
      if (
        errors.insuranceExpiry ||
        errors.fitnessExpiry ||
        errors.permitExpiry ||
        errors.pucExpiry ||
        errors.odometerKm ||
        errors.imageUrl ||
        errors.notes
      ) {
        setMoreOpen(true);
      }
    }
  );

  const showSkeleton = isEdit && getVehicle.isLoading;
  const fetchFailed = isEdit && getVehicle.isError;

  return (
    <FormDialog
      open={isOpen}
      icon={<Car className="h-4 w-4" />}
      title={isEdit ? 'Edit cab' : 'New cab'}
      description={
        <>
          <kbd className="rounded border bg-background px-1 font-mono text-[10px]">Ctrl</kbd> +{' '}
          <kbd className="rounded border bg-background px-1 font-mono text-[10px]">Enter</kbd> saves.
        </>
      }
      form={form}
      onSubmit={submit}
      onClose={() => onClose(false)}
      isSaving={isSaving}
      isLoading={showSkeleton}
      loadError={fetchFailed}
      loadErrorTitle="Could not load this cab"
      loadErrorBody="It may have been removed. Close and refresh the list."
      skeleton={
        <>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-16 w-full" />
        </>
      }
      submitLabel={isEdit ? 'Save changes' : 'Add cab'}
      discardBody="This cab has unsaved changes. Closing now will lose them."
      contentClassName="sm:max-w-xl"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="registrationNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Registration *</FormLabel>
              <FormControl>
                <Input placeholder="MH12AB1234" autoFocus className="h-10 font-mono uppercase tracking-wide" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="vehicleTypeId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cab class *</FormLabel>
              <Select value={field.value ? String(field.value) : ''} onValueChange={(next) => field.onChange(Number(next))}>
                <FormControl>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder={vehicleTypes.isPending ? 'Loading…' : 'Choose a class'} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {classes.length === 0 ? (
                    <SelectItem value="none" disabled>
                      No cab classes yet — add one first
                    </SelectItem>
                  ) : (
                    classes.map((item) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        {item.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="make"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Company</FormLabel>
              <Select
                value={field.value || undefined}
                onValueChange={(value) => {
                  field.onChange(value === NOT_SET ? '' : value);
                  // The old model belongs to the old company; keeping it would save
                  // nonsense like a Hyundai Dzire.
                  form.setValue('model', '', { shouldDirty: true });
                }}
              >
                <FormControl>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Choose a company" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={NOT_SET}>Not set</SelectItem>
                  {withCurrent(
                    VEHICLE_CATALOG.map((entry) => entry.name),
                    field.value
                  ).map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="model"
          render={({ field }) => {
            const make = form.watch('make') ?? '';
            const models = VEHICLE_CATALOG.find((entry) => entry.name === make)?.models ?? [];
            const options = withCurrent(models, field.value);
            return (
              <FormItem>
                <FormLabel>Model</FormLabel>
                <Select
                  value={field.value || undefined}
                  onValueChange={(value) => field.onChange(value === NOT_SET ? '' : value)}
                  disabled={options.length === 0 && !make}
                >
                  <FormControl>
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder={make ? 'Choose a model' : 'Company first'} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NOT_SET}>Not set</SelectItem>
                    {options.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            );
          }}
        />

        <FormField
          control={form.control}
          name="seatingCapacity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Seats *</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  className="h-10 tabular-nums"
                  value={field.value ?? ''}
                  onChange={(event) => field.onChange(event.target.value === '' ? undefined : Number(event.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="fuelType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Fuel</FormLabel>
              <Select value={field.value ?? FuelTypeEnum.Petrol} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {FUEL_VALUES.map((fuel) => (
                    <SelectItem key={fuel} value={fuel}>
                      {FUEL_TYPE_LABELS[fuel]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="driverId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Usual driver</FormLabel>
              <Select
                value={field.value ? String(field.value) : 'NONE'}
                onValueChange={(next) => field.onChange(next === 'NONE' ? null : Number(next))}
              >
                <FormControl>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {/* "None" has to be an option, or a driver once chosen could only
                ever be swapped for another, never cleared. */}
                  <SelectItem value="NONE">None</SelectItem>
                  {drivers.map((driver) => (
                    <SelectItem key={driver.id} value={String(driver.id)}>
                      {driver.name} · {driver.phone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status *</FormLabel>
              <Select value={field.value ?? VehicleStatusEnum.Active} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {STATUS_VALUES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {VEHICLE_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <section className="overflow-hidden rounded-xl border">
        <button
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          className="flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/40"
        >
          <span className="min-w-0 flex-1 text-sm font-semibold leading-tight">Papers, photo &amp; more</span>
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Optional
          </span>
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', moreOpen && 'rotate-180')} />
        </button>

        {moreOpen && (
          <div className="space-y-5 border-t px-4 py-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {PAPER_FIELDS.map((paper) => (
                <FormField
                  key={paper.name}
                  control={form.control}
                  name={paper.name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{paper.label}</FormLabel>
                      <FormControl>
                        <Input type="date" className="h-10" {...field} value={(field.value as string) ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="manufactureYear"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Year</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="2021"
                        className="h-10 tabular-nums"
                        value={field.value ?? ''}
                        onChange={(event) => field.onChange(event.target.value === '' ? null : Number(event.target.value))}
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
                    <Select value={field.value || undefined} onValueChange={(value) => field.onChange(value === NOT_SET ? '' : value)}>
                      <FormControl>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="Choose a colour" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NOT_SET}>Not set</SelectItem>
                        {withCurrent(
                          CAB_COLORS.map((entry) => entry.name),
                          field.value
                        ).map((name) => {
                          const hex = CAB_COLORS.find((entry) => entry.name === name)?.hex;
                          return (
                            <SelectItem key={name} value={name}>
                              <span className="flex items-center gap-2">
                                {hex ? (
                                  <span
                                    aria-hidden
                                    className="inline-block h-3 w-3 rounded-full border border-ink-200"
                                    style={{ backgroundColor: hex }}
                                  />
                                ) : null}
                                {name}
                              </span>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="odometerKm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Odometer (km)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        className="h-10 tabular-nums"
                        value={field.value ?? ''}
                        onChange={(event) => field.onChange(event.target.value === '' ? null : Number(event.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Photo</FormLabel>
                  <FormControl>
                    <SingleImageUpload value={field.value ?? ''} onChange={field.onChange} folder="vehicles" alt="Cab photo" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea rows={3} className="resize-none" placeholder="Anything dispatch should know…" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}
      </section>
    </FormDialog>
  );
}
