'use client';

import DateTimePicker from '@/components/common/data-time-picker/date-time-picker';
import FormDialog from '@/components/common/form-dialog';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useFleetAvailability, useFleetCarOptions, useFleetDriverOptions } from '@/hooks/service-hooks/useFleetService';
import { zodResolver } from '@/lib/zod-resolver';
import { cn } from '@/lib/utils';
import {
  CreateFleetBookingModel,
  FLEET_EDITABLE_STATUSES,
  FleetAvailabilityDto,
  FleetBookingDto,
  FleetBookingFields,
  FleetCarDto,
  FleetTripTypeEnum,
  fleetBookableDates,
  fleetToday,
} from '@cms/types';
import { format } from 'date-fns';
import { CalendarClock, CalendarDays, Car, CheckCircle2, MoveRight, Repeat, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { formatMoney } from '../format';
import { fleetDays, fleetTime, formatFleetDate, StepTitle } from './fleet-ui';

/*
 * The counter booking form, on the back-office's shared FormDialog shell: react-hook-form
 * over the same `FleetBookingFields` Zod schema the API validates with, so the browser and
 * the server cannot disagree about what a bookable rental is. The shell supplies the frame -
 * header tile, Ctrl+Enter, the scrolling body, the unsaved-changes marker and the discard
 * prompt; this file supplies only the fields.
 *
 * Three ways in, one form: a fresh booking (optionally with the car pre-picked from the
 * schedule), an edit of a CONFIRMED booking, and the return leg of a one-way trip - the
 * draft for that comes from the API already reversed, so this form just shows it.
 *
 * The one check Zod cannot run is whether the car is free: that needs the database, so it is
 * asked per keystroke window via /fleet/availability and re-checked under a lock on save.
 */

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** RHF holds the model's own types; selects hand their strings to Zod's coercions on submit. */
type FormValues = CreateFleetBookingModel;

const blank = (): FormValues => ({
  customerName: '',
  customerPhone: '',
  bookingDate: fleetToday(),
  isFullDay: true,
  startTime: null,
  endTime: null,
  tripType: FleetTripTypeEnum.OneWay,
  returnTime: null,
  carId: 0,
  driverId: null,
  fromAddress: '',
  toAddress: '',
  price: undefined as unknown as number,
  notes: null,
});

const fromBooking = (b: FleetBookingDto): FormValues => ({
  customerName: b.customerName,
  customerPhone: b.customerPhone,
  bookingDate: typeof b.bookingDate === 'string' ? b.bookingDate.slice(0, 10) : b.bookingDate.toISOString().slice(0, 10),
  isFullDay: b.isFullDay,
  startTime: b.isFullDay ? null : fleetTime(b.slotStart),
  endTime: b.isFullDay ? null : fleetTime(b.slotEnd),
  tripType: b.tripType,
  returnTime: b.returnAt ? fleetTime(b.returnAt) : null,
  carId: b.car.carId,
  driverId: b.car.driverId,
  fromAddress: b.fromAddress,
  toAddress: b.toAddress,
  price: b.price,
  notes: b.notes ?? null,
});

const fromDraft = (d: CreateFleetBookingModel): FormValues => ({
  ...blank(),
  bookingDate: d.bookingDate,
  isFullDay: d.isFullDay ?? false,
  startTime: d.startTime ?? null,
  endTime: d.endTime ?? null,
  tripType: d.tripType ?? FleetTripTypeEnum.OneWay,
  returnTime: d.returnTime ?? null,
  carId: d.carId,
  driverId: d.driverId ?? null,
  fromAddress: d.fromAddress,
  toAddress: d.toAddress,
  notes: d.notes ?? null,
  returnForBookingId: d.returnForBookingId ?? null,
});

export interface BookingFormProps {
  open: boolean;
  onClose: () => void;
  /** Edit mode when set. Only CONFIRMED bookings are editable; the screen enforces that too. */
  booking?: FleetBookingDto | null;
  /** The API's pre-filled return leg, when this booking fills a one-way trip's empty drive home. */
  returnDraft?: CreateFleetBookingModel | null;
  /** Who is driving back and from where - header copy for the return-leg case. */
  returnOf?: { registrationNumber: string; driverName: string; emptyAt: string } | null;
  initialCarId?: number;
  initialDate?: string;
  pending: boolean;
  /** The API's own message when the save failed - shown verbatim, it is written for the office. */
  serverError: string | null;
  onSubmit: (model: CreateFleetBookingModel) => void;
}

export function FleetBookingForm({
  open,
  onClose,
  booking,
  returnDraft,
  returnOf,
  initialCarId,
  initialDate,
  pending,
  serverError,
  onSubmit,
}: BookingFormProps) {
  const [driverTouched, setDriverTouched] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver<FormValues>(FleetBookingFields),
    defaultValues: blank(),
  });
  const { reset, setError, watch, setValue } = form;

  // Fill per open, not per fetch: a background refetch must not overwrite half-typed fields.
  useEffect(() => {
    if (!open) return;
    if (booking) {
      reset(fromBooking(booking));
      setDriverTouched(true);
    } else if (returnDraft) {
      reset(fromDraft(returnDraft));
      setDriverTouched(true);
    } else {
      reset({ ...blank(), bookingDate: initialDate ?? fleetToday(), carId: initialCarId ?? 0 });
      setDriverTouched(false);
    }
  }, [open, booking, returnDraft, initialCarId, initialDate, reset]);

  const cars = useFleetCarOptions();
  const drivers = useFleetDriverOptions();

  const bookingDate = watch('bookingDate');
  const isFullDay = watch('isFullDay') ?? false;
  const startTime = watch('startTime') ?? '';
  const endTime = watch('endTime') ?? '';
  const tripType = watch('tripType') ?? FleetTripTypeEnum.OneWay;
  const carId = watch('carId');
  const price = watch('price');

  const timesKnown = isFullDay || (HH_MM.test(startTime) && HH_MM.test(endTime) && startTime < endTime);
  const availability = useFleetAvailability(
    open && timesKnown
      ? {
          date: bookingDate,
          isFullDay,
          startTime: isFullDay ? undefined : startTime,
          endTime: isFullDay ? undefined : endTime,
        }
      : null
  );

  const availabilityByCar = useMemo(() => {
    const map = new Map<number, FleetAvailabilityDto>();
    for (const row of availability.data ?? []) map.set(row.carId, row);
    return map;
  }, [availability.data]);

  const carRows: FleetCarDto[] = cars.data?.data ?? [];
  const selectedCar = carRows.find((c) => c.id === Number(carId)) ?? null;

  // Pre-fill the car's usual driver until the office picks one by hand.
  useEffect(() => {
    if (driverTouched || !selectedCar) return;
    setValue('driverId', selectedCar.defaultDriverId ?? null);
  }, [selectedCar, driverTouched, setValue]);

  const dateOptions = useMemo(() => {
    const options = fleetDays();
    if (booking) {
      const bookedFor = typeof booking.bookingDate === 'string' ? booking.bookingDate.slice(0, 10) : booking.bookingDate.toISOString().slice(0, 10);
      if (!options.some((o) => o.value === bookedFor)) options.unshift({ value: bookedFor, label: 'Booked for', sub: formatFleetDate(bookedFor) });
    }
    return options;
  }, [booking]);

  // The days the calendar offers: the bookable window, plus - when editing - the day the
  // booking already sits on, so an edit opened past the horizon still shows its own date.
  const selectableDates = useMemo(() => new Set([...fleetBookableDates(), ...dateOptions.map((d) => d.value)]), [dateOptions]);

  /** A car is free when nothing blocks it - or when the only thing in the way is the booking being edited. */
  const clashOf = (id: number): FleetAvailabilityDto | null => {
    const row = availabilityByCar.get(id);
    if (!row || row.isAvailable) return null;
    if (booking && row.conflictReference === booking.reference) return null;
    return row;
  };

  /** Zod has already parsed and coerced `values`; only the availability check remains. */
  const save = (values: FormValues) => {
    const clash = clashOf(Number(values.carId));
    if (clash) {
      setError('carId', { type: 'custom', message: `That car is already booked (${clash.conflictReference ?? 'another rental'}).` });
      return;
    }
    onSubmit({
      ...values,
      startTime: values.isFullDay ? null : values.startTime,
      endTime: values.isFullDay ? null : values.endTime,
      returnTime: values.tripType === FleetTripTypeEnum.RoundTrip ? values.returnTime : null,
      // The draft names the one-way trip this return leg is sold against; keep that tie.
      ...(returnDraft?.returnForBookingId ? { returnForBookingId: returnDraft.returnForBookingId } : {}),
    });
  };

  const segment = (active: boolean) =>
    cn(
      'flex flex-1 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      active ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-card text-ink-700 hover:border-ink-300'
    );

  // The recap under the steps: what will be booked, as it stands. `—` marks what is missing.
  const priceNumber = Number(price);
  const recap = [
    dateOptions.find((d) => d.value === bookingDate)?.label ?? (bookingDate ? formatFleetDate(bookingDate) : 'date —'),
    isFullDay ? 'Full day' : startTime && endTime ? `${startTime}–${endTime}` : 'time —',
    selectedCar ? selectedCar.registrationNumber : 'car —',
    Number.isFinite(priceNumber) && priceNumber > 0 ? formatMoney(priceNumber) : 'price —',
  ].join(' · ');

  return (
    <FormDialog
      open={open}
      icon={<Car className="h-4 w-4" />}
      title={booking ? `Edit booking ${booking.reference}` : returnOf ? `Book a return customer - ${returnOf.registrationNumber}` : 'New fleet booking'}
      description={
        returnOf
          ? `${returnOf.driverName} is empty at ${returnOf.emptyAt}. Fill the ride back.`
          : 'Rent one of the company cars with its driver - today or tomorrow only.'
      }
      form={form}
      onSubmit={form.handleSubmit(save)}
      onClose={onClose}
      isSaving={pending}
      submitLabel={booking ? 'Save changes' : 'Confirm booking'}
      discardBody="This booking has unsaved changes. Closing now will lose them."
      contentClassName="sm:max-w-3xl"
    >
      {/* 1 · Customer */}
      <section className="space-y-4">
        <StepTitle step={1} title="Customer" hint="Who is renting the car" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="customerName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Customer name *</FormLabel>
                <FormControl>
                  <Input autoFocus maxLength={100} {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="customerPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Customer phone *</FormLabel>
                <FormControl>
                  <Input type="tel" placeholder="+91 98123 45678" maxLength={20} {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </section>

      {/* 2 · Schedule */}
      <section className="space-y-3 border-t border-ink-100 pt-5">
        <StepTitle step={2} title="Schedule" hint="When the car goes out, and whether it comes back" />

        <FormField
          control={form.control}
          name="bookingDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date *</FormLabel>
              <div className="flex flex-wrap items-stretch gap-2">
                {dateOptions.map((d) => (
                  <button key={d.value} type="button" className={segment(field.value === d.value)} onClick={() => field.onChange(d.value)}>
                    <CalendarDays className="h-4 w-4 shrink-0" />
                    <span>
                      <span className="block text-sm font-semibold">{d.label}</span>
                      <span className={`block text-xs ${field.value === d.value ? 'text-ink-300' : 'text-ink-400'}`}>{d.sub}</span>
                    </span>
                  </button>
                ))}
                {/* The same field as a calendar, for people who reach for a date picker.
                    Days outside the bookable window are greyed out, and the shared schema
                    repeats the rule ("today or tomorrow only") as the last word. */}
                <div className="w-full sm:w-52 sm:self-center">
                  <DateTimePicker
                    mode="single"
                    placeholder="Pick a date"
                    buttonClass="h-10 rounded-lg border-input bg-background"
                    value={field.value ? new Date(`${field.value}T00:00:00`) : undefined}
                    selected={field.value ? new Date(`${field.value}T00:00:00`) : undefined}
                    disabled={(day) => !selectableDates.has(format(day, 'yyyy-MM-dd'))}
                    onSelect={(day) => {
                      if (day) field.onChange(format(day, 'yyyy-MM-dd'));
                    }}
                  />
                </div>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="isFullDay"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Booking window *</FormLabel>
              <div className="flex gap-2">
                <button type="button" className={segment(field.value === true)} onClick={() => field.onChange(true)}>
                  <CalendarDays className="h-4 w-4 shrink-0" />
                  <span className="text-sm font-semibold">Full day</span>
                </button>
                <button type="button" className={segment(field.value !== true)} onClick={() => field.onChange(false)}>
                  <CalendarClock className="h-4 w-4 shrink-0" />
                  <span className="text-sm font-semibold">Time slot</span>
                </button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        {!isFullDay && (
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="startTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start time *</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="endTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End time *</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        <FormField
          control={form.control}
          name="tripType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Trip *</FormLabel>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={segment(field.value === FleetTripTypeEnum.OneWay)}
                  onClick={() => field.onChange(FleetTripTypeEnum.OneWay)}
                >
                  <MoveRight className="h-4 w-4 shrink-0" />
                  <span>
                    <span className="block text-sm font-semibold">One way</span>
                    <span className={`block text-xs ${field.value === FleetTripTypeEnum.OneWay ? 'text-ink-300' : 'text-ink-400'}`}>
                      Driver reports the drop
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className={segment(field.value === FleetTripTypeEnum.RoundTrip)}
                  onClick={() => field.onChange(FleetTripTypeEnum.RoundTrip)}
                >
                  <Repeat className="h-4 w-4 shrink-0" />
                  <span>
                    <span className="block text-sm font-semibold">Round trip</span>
                    <span className={`block text-xs ${field.value === FleetTripTypeEnum.RoundTrip ? 'text-ink-300' : 'text-ink-400'}`}>
                      Driver waits and brings them back
                    </span>
                  </span>
                </button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        {tripType === FleetTripTypeEnum.RoundTrip && (
          <div className="sm:w-1/2">
            <FormField
              control={form.control}
              name="returnTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Return time *</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <p className="mb-0 text-xs text-ink-500">When the customer leaves the destination to come back.</p>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}
      </section>

      {/* 3 · Car & driver */}
      <section className="space-y-4 border-t border-ink-100 pt-5">
        <StepTitle
          step={3}
          title="Car & driver"
          hint={timesKnown ? 'Availability is checked for the window above' : 'Enter the times above to check availability'}
        />

        <FormField
          control={form.control}
          name="carId"
          render={({ field }) => (
            <FormItem>
              {carRows.length === 0 ? (
                <p className="mb-0 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-ink-700">
                  No active cars in the fleet. Add one under Fleet Cars first.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {carRows.map((car) => {
                    const selected = Number(field.value) === car.id;
                    const clash = clashOf(car.id);
                    const checked = timesKnown && availability.isSuccess;
                    return (
                      <button
                        key={car.id}
                        type="button"
                        disabled={Boolean(clash)}
                        onClick={() => field.onChange(car.id)}
                        className={cn(
                          'flex items-start gap-3 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          selected ? 'border-ink-900 bg-ink-50/60 ring-2 ring-ink-900' : 'border-ink-200 bg-card hover:border-ink-300',
                          clash && 'cursor-not-allowed bg-ink-50 opacity-60'
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                            selected ? 'bg-ink-900 text-brand-300' : 'bg-ink-100 text-ink-400'
                          )}
                        >
                          <Car className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink-900">
                            {[car.make, car.model].filter(Boolean).join(' ') || car.registrationNumber}
                          </span>
                          <span className="block text-xs text-ink-500">
                            <span className="font-mono">{car.registrationNumber}</span> - {car.seatingCapacity} seats
                          </span>
                          {checked ? (
                            <span className={cn('mt-1 flex items-center gap-1 text-xs font-medium', clash ? 'text-destructive' : 'text-success')}>
                              {clash ? <XCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                              {clash ? `Booked (${clash.conflictReference ?? 'held'})` : 'Free for this window'}
                            </span>
                          ) : (
                            <span className="mt-1 block text-xs text-ink-400">Enter the times to check availability</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="sm:w-1/2">
          <FormField
            control={form.control}
            name="driverId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Driver *</FormLabel>
                <FormControl>
                  <select
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:focus:ring-brand-400/30"
                    value={field.value != null ? String(field.value) : ''}
                    onChange={(e) => {
                      setDriverTouched(true);
                      field.onChange(e.target.value === '' ? null : Number(e.target.value));
                    }}
                  >
                    <option value="">
                      {selectedCar?.defaultDriverName ? `${selectedCar.defaultDriverName} (the car's usual driver)` : '- Choose a driver -'}
                    </option>
                    {(drivers.data?.data ?? []).map((driver) => (
                      <option key={driver.id} value={driver.id}>
                        {driver.name}
                        {driver.isLicenceExpired ? ' (licence expired)' : ''}
                      </option>
                    ))}
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </section>

      {/* 4 · Route & price */}
      <section className="space-y-4 border-t border-ink-100 pt-5">
        <StepTitle step={4} title="Route & price" hint="Where the trip runs, and what was agreed" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="fromAddress"
            render={({ field }) => (
              <FormItem>
                <FormLabel>From (pickup) *</FormLabel>
                <FormControl>
                  <Input maxLength={500} {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="toAddress"
            render={({ field }) => (
              <FormItem>
                <FormLabel>To (drop) *</FormLabel>
                <FormControl>
                  <Input maxLength={500} {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price (Rs.) *</FormLabel>
                <FormControl>
                  <Input type="number" min={1} step="1" placeholder="2500" {...field} value={field.value ?? ''} />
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
                  <Textarea rows={2} maxLength={2000} {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </section>

      {serverError && (
        <p className="mb-0 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive" role="alert">
          {serverError}
        </p>
      )}

      {/* The recap: what will be booked, as it stands. */}
      <p className="mb-0 truncate border-t border-ink-100 pt-3 text-xs font-medium text-ink-500" title={recap}>
        {recap}
      </p>
    </FormDialog>
  );
}

/** Whether the screen should offer Edit for this booking. */
export const isEditable = (b: FleetBookingDto): boolean => FLEET_EDITABLE_STATUSES.includes(b.status);
