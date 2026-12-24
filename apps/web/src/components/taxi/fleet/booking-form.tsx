'use client';

import DateTimePicker from '@/components/common/data-time-picker/date-time-picker';
import FormPage from '@/components/common/form-page';
import TimeSelect, { formatDuration, formatTime12, minutesBetween } from '@/components/common/time-select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { BookingMap } from '@/components/taxi/booking-map';
import { PlacePicker, type PlacePoint } from '@/components/taxi/place-picker';
import { useCurrentPosition } from '@/hooks/use-current-position';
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
  FleetTripType,
  FleetTripTypeEnum,
  fleetIsBookableDate,
  fleetLastBookableDate,
  fleetToday,
} from '@cms/types';
import { format } from 'date-fns';
import { CalendarDays, Car, CheckCircle2, Clock, MapPin, MoveRight, Repeat, Wallet, XCircle } from 'lucide-react';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { formatMoney } from '../format';
import { fleetDays, fleetTime, formatFleetDate } from './fleet-ui';
import { Button } from '../ui';

/*
 * The counter booking form, on the back-office's shared FormPage shell: react-hook-form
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
  fromLatitude: null,
  fromLongitude: null,
  toAddress: '',
  toLatitude: null,
  toLongitude: null,
  price: undefined as unknown as number,
  advanceAmount: null,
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
  fromLatitude: b.fromLatitude,
  fromLongitude: b.fromLongitude,
  toAddress: b.toAddress,
  toLatitude: b.toLatitude,
  toLongitude: b.toLongitude,
  price: b.price,
  advanceAmount: b.advanceAmount,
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
  fromLatitude: d.fromLatitude ?? null,
  fromLongitude: d.fromLongitude ?? null,
  toAddress: d.toAddress,
  toLatitude: d.toLatitude ?? null,
  toLongitude: d.toLongitude ?? null,
  advanceAmount: d.advanceAmount ?? null,
  returnForBookingId: d.returnForBookingId ?? null,
});

export interface BookingFormProps {
  onClose: () => void;
  /** Edit mode when set. Only CONFIRMED bookings are editable; the screen enforces that too. */
  booking?: FleetBookingDto | null;
  /** The API's pre-filled return leg, when this booking fills a one-way trip's empty drive home. */
  returnDraft?: CreateFleetBookingModel | null;
  /** Who is driving back and from where - header copy for the return-leg case. */
  /** Shown while the record or the return-leg draft is still being fetched. */
  isLoading?: boolean;
  loadError?: boolean;
  loadErrorTitle?: string;
  loadErrorBody?: string;
  initialCarId?: number;
  initialDate?: string;
  /** The desk pre-shapes the trip: one way out, or out and back. */
  initialTripType?: FleetTripType;
  pending: boolean;
  /** The API's own message when the save failed - shown verbatim, it is written for the office. */
  serverError: string | null;
  onSubmit: (model: CreateFleetBookingModel) => void;
}

export function FleetBookingForm({
  onClose,
  booking,
  returnDraft,
  isLoading = false,
  loadError = false,
  loadErrorTitle,
  loadErrorBody,
  initialCarId,
  initialDate,
  initialTripType,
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

  // Fill once per record, not per fetch: a background refetch must not overwrite half-typed
  // fields. On a page this runs on mount, because leaving unmounts the form entirely.
  useEffect(() => {
    if (booking) {
      reset(fromBooking(booking));
      setDriverTouched(true);
    } else if (returnDraft) {
      reset(fromDraft(returnDraft));
      setDriverTouched(true);
    } else {
      reset({ ...blank(), bookingDate: initialDate ?? fleetToday(), carId: initialCarId ?? 0, tripType: initialTripType ?? FleetTripTypeEnum.OneWay });
      setDriverTouched(false);
    }
  }, [booking, returnDraft, initialCarId, initialDate, initialTripType, reset]);

  const cars = useFleetCarOptions();
  const drivers = useFleetDriverOptions();

  /*
   * Where the counter itself is, as the blue dot on the map and as its centre until a place
   * is picked - otherwise the map opens on the whole of India and the clerk has to find their
   * own town before the pickup means anything.
   *
   * `auto` is justified here because the map is on screen to show the answer. The hook asks
   * once and never nags, and every field still works if the browser refuses.
   */
  const { position: here } = useCurrentPosition({ auto: true });

  const bookingDate = watch('bookingDate');
  const isFullDay = watch('isFullDay') ?? false;
  const startTime = watch('startTime') ?? '';
  const endTime = watch('endTime') ?? '';
  const tripType = watch('tripType') ?? FleetTripTypeEnum.OneWay;
  const carId = watch('carId');
  const price = watch('price');
  const advanceAmount = watch('advanceAmount');

  /*
   * The pickers speak PlacePoint; the booking stores an address and a nullable fix. These two
   * helpers are the only place the two shapes meet, so an address can never be saved with
   * somebody else's coordinates still attached.
   *
   * A point is built only when there is a fix to build it from: the office can still type an
   * address the search does not know, and that booking has to save - it simply has no pin.
   */
  const pointOf = (address: string, lat: number | null | undefined, lng: number | null | undefined): PlacePoint | null =>
    lat == null || lng == null ? null : { address, latitude: lat, longitude: lng };

  const setPoint = (which: 'from' | 'to', point: PlacePoint | null) => {
    const dirty = { shouldDirty: true, shouldValidate: true } as const;
    if (which === 'from') {
      setValue('fromAddress', point?.address ?? '', dirty);
      setValue('fromLatitude', point?.latitude ?? null, dirty);
      setValue('fromLongitude', point?.longitude ?? null, dirty);
    } else {
      setValue('toAddress', point?.address ?? '', dirty);
      setValue('toLatitude', point?.latitude ?? null, dirty);
      setValue('toLongitude', point?.longitude ?? null, dirty);
    }
  };

  const fromPoint = pointOf(watch('fromAddress') ?? '', watch('fromLatitude'), watch('fromLongitude'));
  const toPoint = pointOf(watch('toAddress') ?? '', watch('toLatitude'), watch('toLongitude'));
  // A number <input> gives react-hook-form a string ("2500"), and only Zod's coercion makes
  // it a number, on submit. So everything watched while typing is text and has to be coerced
  // here - comparing it as a number is what keeps the balance from silently reading zero.
  const priceNumber = Number(price);
  const priceKnown = Number.isFinite(priceNumber) && priceNumber > 0;
  const advanceNumber = Number(advanceAmount) || 0;
  const balance = priceKnown ? Math.max(0, priceNumber - advanceNumber) : null;

  const timesKnown = isFullDay || (HH_MM.test(startTime) && HH_MM.test(endTime) && startTime < endTime);
  const availability = useFleetAvailability(
    timesKnown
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

  /*
   * Which days the calendar will accept: anything from today to the horizon, plus - when
   * editing - the day the booking already sits on, so a booking taken before the window
   * moved still opens on its own date instead of a disabled one.
   *
   * A predicate rather than a set, because the window is now about sixty days wide and the
   * calendar asks about every day it paints, including months either side of the horizon.
   */
  const ownDates = useMemo(() => new Set(dateOptions.map((d) => d.value)), [dateOptions]);
  const isSelectableDate = (date: string) => fleetIsBookableDate(date) || ownDates.has(date);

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

  const selectedDriver = (drivers.data?.data ?? []).find((d) => d.id === Number(watch('driverId'))) ?? null;
  const customerName = watch('customerName') ?? '';
  const customerPhone = watch('customerPhone') ?? '';

  const segment = (active: boolean) =>
    cn(
      'flex flex-1 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      active ? 'border-ink-900 bg-ink-900 text-white shadow-sm' : 'border-ink-200 bg-card text-ink-700 hover:border-ink-300 hover:bg-ink-50/50'
    );

  const dateLabel = dateOptions.find((d) => d.value === bookingDate)?.label ?? (bookingDate ? formatFleetDate(bookingDate) : null);
  const slotMinutes = minutesBetween(startTime, endTime);
  const windowLabel = isFullDay
    ? 'Full day'
    : slotMinutes != null
      ? `${formatTime12(startTime)} - ${formatTime12(endTime)} (${formatDuration(slotMinutes)})`
      : null;
  return (
    <FormPage
      icon={<Car className="h-4 w-4" />}
      title={booking ? `Edit booking ${booking.reference}` : returnDraft ? 'Book a return customer' : 'New fleet booking'}
      description={
        returnDraft
          ? `This car is driving back empty from ${returnDraft.fromAddress}. Fill the ride home.`
          : `Rent one of the company cars with its driver - from today up to ${formatFleetDate(fleetLastBookableDate())}.`
      }
      isLoading={isLoading}
      loadError={loadError}
      {...(loadErrorTitle ? { loadErrorTitle } : {})}
      {...(loadErrorBody ? { loadErrorBody } : {})}
      form={form}
      onSubmit={form.handleSubmit(save)}
      onClose={onClose}
      isSaving={pending}
      submitLabel={booking ? 'Save changes' : 'Confirm booking'}
      discardBody="This booking has unsaved changes. Leaving now will lose them."
      contentClassName="max-w-6xl"
    >
      {/*
       * Two columns: the form on the left, and on the right a summary that fills in as the
       * clerk types. The counter reads that summary back down the phone - "a Swift, Thursday
       * full day, two thousand five hundred, five hundred advance" - so it is laid out to be
       * read aloud rather than to repeat the fields.
       *
       * It is only a mirror: nothing is entered there, so a narrow screen can drop it below
       * the form without putting anything out of reach.
       */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-5">
          {serverError && (
            <p className="mb-0 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive" role="alert">
              {serverError}
            </p>
          )}

          {/* <Section icon={<User className="h-4 w-4" />} title="Customer" hint="Who is renting the car">
        
          </Section> */}
    <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer name *</FormLabel>
                    <FormControl>
                      <Input autoFocus maxLength={100} placeholder="Full name" {...field} value={field.value ?? ''} />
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
          {/* <Section icon={<CalendarClock className="h-4 w-4" />} title="Schedule" hint="When the car goes out, and whether it comes back">
           </Section> */}
            <FormField
              control={form.control}
              name="bookingDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date *</FormLabel> 
                  <div className="flex flex-wrap items-stretch gap-2">
                    {dateOptions.map((d) => (
                      <Button key={d.value} type="button" className={segment(field.value === d.value)} onClick={() => field.onChange(d.value)}>
                        <CalendarDays className="h-4 w-4 shrink-0" />
                        <span>
                          <span className="block text-sm font-semibold">{d.label}</span>
                          <span className={field.value === d.value ? 'block text-xs text-ink-300' : 'block text-xs text-ink-400'}>{d.sub}</span>
                        </span>
                      </Button>
                    ))}
                   
                    <div className="w-full sm:w-52 sm:self-center">
                      <DateTimePicker
                        mode="single"
                        placeholder="Pick a date"
                        buttonClass="h-10 rounded-lg border-input bg-background"
                        value={field.value ? new Date(`${field.value}T00:00:00`) : undefined}
                        selected={field.value ? new Date(`${field.value}T00:00:00`) : undefined}
                        disabled={(day) => !isSelectableDate(format(day, 'yyyy-MM-dd'))}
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
                      <Clock className="h-4 w-4 shrink-0" />
                      <span className="text-sm font-semibold">Time slot</span>
                    </button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!isFullDay && (
              <div className="space-y-2 rounded-xl bg-ink-50/60 p-4">
                <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start time *</FormLabel>
                      <FormControl>
                        <TimeSelect value={field.value} onChange={field.onChange} placeholder="Car leaves at" />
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
                        <TimeSelect value={field.value} onChange={field.onChange} after={startTime} placeholder="Car is back by" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                </div>
                {/* How long the car is out, worked from the two pickers - the number the
                    price is argued over, and a check that AM and PM were not swapped. */}
                {slotMinutes != null && (
                  <p className="mb-0 text-xs text-ink-500">
                    Car is out for <span className="font-semibold text-ink-900">{formatDuration(slotMinutes)}</span>
                  </p>
                )}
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
                        <span className={field.value === FleetTripTypeEnum.OneWay ? 'block text-xs text-ink-300' : 'block text-xs text-ink-400'}>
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
                        <span className={field.value === FleetTripTypeEnum.RoundTrip ? 'block text-xs text-ink-300' : 'block text-xs text-ink-400'}>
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
              <div className="rounded-xl bg-ink-50/60 p-4 sm:w-1/2">
                <FormField
                  control={form.control}
                  name="returnTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Return time *</FormLabel>
                      <FormControl>
                        <TimeSelect value={field.value} onChange={field.onChange} placeholder="Customer starts back at" />
                      </FormControl>
                      <p className="mb-0 text-xs text-ink-500">When the customer leaves the destination to come back.</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}
         

          <Section
            icon={<Car className="h-4 w-4" />}
            title="Car & driver"
            hint={timesKnown ? 'Availability is checked for the window above' : 'Enter the times above to check availability'}
          >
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
          </Section>

          {/* The same place search and map the public quote screen uses, so an address typed at
              the counter is the same address the driver's trip link will show. The pickers bias
              each other: searching "station" for the drop means the one near the pickup. */}
          <Section icon={<MapPin className="h-4 w-4" />} title="Route" hint="Where the trip picks up and drops off" bodyClassName="p-0">
            <div className="grid gap-4">
              {/* Centred against the map rather than pinned to the top, so the card reads as one
                  block instead of two fields above a slab of empty space. */}
              <div className="flex flex-col justify-center gap-3 p-5">
                <PlacePicker
                  label="From (pickup) *"
                  marker="A"
                  value={fromPoint}
                  onChange={(point) => setPoint('from', point)}
                  placeholder="Search a pickup point"
                  near={toPoint}
                />
                <PlacePicker
                  label="To (drop) *"
                  marker="B"
                  value={toPoint}
                  onChange={(point) => setPoint('to', point)}
                  placeholder="Search a destination"
                  near={fromPoint}
                />
                {/* The resolver reports on the address, which is what the schema requires; the
                    coordinates are optional and have nothing of their own to say. */}
                <FormField control={form.control} name="fromAddress" render={() => <FormMessage />} />
                <FormField control={form.control} name="toAddress" render={() => <FormMessage />} />
              
              <BookingMap pickup={fromPoint} drop={toPoint} here={here} className="h-[260px] w-full lg:h-full lg:min-h-[240px] lg:rounded-l-none lg:rounded-r-2xl" />
             </div>
             </div>
          </Section>

          <Section icon={<Wallet className="h-4 w-4" />} title="Payment" hint="What was agreed, and what has been taken">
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
                name="advanceAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Advance payment (Rs.)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step="1" placeholder="0" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* The balance is shown, never stored: a stored total and a stored balance drift
                apart the moment one of them is edited. */}
            {balance !== null && (
              <div className="flex items-center justify-between rounded-xl bg-ink-50/70 px-4 py-3">
                <span className="text-sm text-ink-600">
                  {formatMoney(priceNumber)} agreed
                  {advanceNumber > 0 ? `, ${formatMoney(advanceNumber)} taken` : ', nothing taken yet'}
                </span>
                <span className="text-right">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-400">Balance due</span>
                  <span className="block text-lg font-extrabold leading-tight text-ink-900">{formatMoney(balance)}</span>
                </span>
              </div>
            )}
          </Section>
        </div>

        <aside className="lg:sticky lg:top-20">
          <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-ink-900 via-ink-800 to-ink-950 shadow-card ring-1 ring-inset ring-white/10">
            <div className="border-b border-white/10 px-5 py-4">
              <p className="mb-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300">
                {booking ? booking.reference : 'Booking summary'}
              </p>
              <p className="mb-0 mt-1 text-sm text-ink-300">Read this back before you confirm.</p>
            </div>

            <dl className="space-y-3.5 px-5 py-4">
              <SummaryRow label="Customer" value={customerName} sub={customerPhone} />
              <SummaryRow label="When" value={dateLabel} sub={windowLabel} />
              <SummaryRow label="Trip" value={tripType === FleetTripTypeEnum.RoundTrip ? 'Round trip' : 'One way'} />
              <SummaryRow label="Car" value={selectedCar?.registrationNumber} sub={selectedDriver?.name ?? selectedCar?.defaultDriverName} />
              <SummaryRow label="Pickup" value={watch('fromAddress')} />
              <SummaryRow label="Drop" value={watch('toAddress')} />
            </dl>

            <div className="border-t border-white/10 px-5 py-4">
              {priceKnown ? (
                <>
                  <div className="flex items-baseline justify-between text-sm text-ink-300">
                    <span>Price</span>
                    <span className="font-semibold text-white">{formatMoney(priceNumber)}</span>
                  </div>
                  {advanceNumber > 0 && (
                    <div className="mt-1.5 flex items-baseline justify-between text-sm text-ink-300">
                      <span>Advance</span>
                      <span className="font-semibold text-brand-300">- {formatMoney(advanceNumber)}</span>
                    </div>
                  )}
                  <div className="mt-3 flex items-baseline justify-between border-t border-white/10 pt-3">
                    <span className="text-sm font-semibold text-white">Balance due</span>
                    <span className="text-xl font-extrabold text-brand-300">{formatMoney(balance ?? 0)}</span>
                  </div>
                </>
              ) : (
                <p className="mb-0 text-sm text-ink-400">Enter a price to see the balance.</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </FormPage>
  );
}

/** One card in the form: an icon, a title, a line of help, and the fields. */
function Section({
  icon,
  title,
  hint,
  children,
  bodyClassName,
}: {
  icon: ReactNode;
  title: string;
  hint: string;
  children: ReactNode;
  bodyClassName?: string;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-ink-100 bg-card shadow-sm">
      <header className="flex items-center gap-3 border-b border-ink-100 bg-ink-50/50 px-5 py-3.5">
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-brand-300">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="mb-0 text-sm font-bold text-ink-900">{title}</h2>
          <p className="mb-0 text-xs text-ink-500">{hint}</p>
        </div>
      </header>
      <div className={cn('space-y-4 p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/**
 * One line of the summary. An empty value shows a dash rather than disappearing, so the
 * clerk can see at a glance which part of the booking is still missing.
 */
function SummaryRow({ label, value, sub }: { label: string; value?: string | null; sub?: string | null }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{label}</dt>
      <dd className={cn('mb-0 mt-0.5 break-words text-sm font-semibold', value ? 'text-white' : 'text-ink-500')}>{value || '-'}</dd>
      {value && sub && <dd className="mb-0 break-words text-xs text-ink-300">{sub}</dd>}
    </div>
  );
}

/** Whether the screen should offer Edit for this booking. */
export const isEditable = (b: FleetBookingDto): boolean => FLEET_EDITABLE_STATUSES.includes(b.status);
