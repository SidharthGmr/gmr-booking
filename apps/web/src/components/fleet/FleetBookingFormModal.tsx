import {
  FleetBookingType,
  FleetTripType,
  toFleetTime,
  type CreateFleetBookingDto,
  type FleetPlaceDto,
  type IFleetBooking,
  type LocationInputDto,
} from '@taxi/shared';
import { CalendarClock, CalendarDays, Car, CheckCircle2, MoveRight, Repeat, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { LocationSearchField } from '@/components/booking/LocationSearchField';
import { Alert, Button, Input, Modal, Select, Skeleton, Textarea } from '@/components/ui';
import { useUserLocation } from '@/hooks/useUserLocation';
import { useFleetAvailability, useFleetDrivers } from '@/hooks/service-hooks/useFleetService';
import { cn, humanize, shortAddress } from '@/lib/utils';
import { findClash, formatFleetDate, formatSlot, useFleetDays } from './fleet-ui';

interface TextValues {
  customerName: string;
  customerPhone: string;
  startTime: string;
  endTime: string;
  returnTime: string;
  price: string;
  notes: string;
}

const toHHmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Next half hour from now (fleet time zone) and two hours after it, or blanks late at night. */
function suggestReturnSlot(): { start: string; end: string } {
  const [h, m] = toFleetTime(new Date()).split(':').map(Number);
  const start = Math.ceil((h * 60 + m + 1) / 30) * 30;
  if (start > 23 * 60) return { start: '', end: '' };
  return { start: toHHmm(start), end: toHHmm(Math.min(start + 120, 23 * 60 + 59)) };
}

interface FleetBookingFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Edit mode when set. */
  booking?: IFleetBooking | null;
  /** New booking that fills this one-way trip's empty return leg. */
  returnFor?: IFleetBooking | null;
  initialDate?: string;
  initialCarId?: string;
  loading?: boolean;
  onSubmit: (dto: CreateFleetBookingDto) => void;
}

/** LocationSearchField needs coordinates; free-text places get 0/0 placeholders for display only. */
const toFieldValue = (place: FleetPlaceDto | null): LocationInputDto | null =>
  place?.address
    ? { address: place.address, latitude: place.latitude ?? 0, longitude: place.longitude ?? 0 }
    : null;

export function FleetBookingFormModal({
  open,
  onClose,
  booking,
  returnFor,
  initialDate,
  initialCarId,
  loading,
  onSubmit,
}: FleetBookingFormModalProps) {
  const days = useFleetDays();
  const { register, handleSubmit, reset, watch, formState } = useForm<TextValues>();
  const [bookingDate, setBookingDate] = useState(days[0].value);
  const [type, setType] = useState<FleetBookingType>(FleetBookingType.FULL_DAY);
  const [tripType, setTripType] = useState<FleetTripType>(FleetTripType.ONE_WAY);
  const [carId, setCarId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [driverTouched, setDriverTouched] = useState(false);
  const [from, setFrom] = useState<FleetPlaceDto | null>(null);
  const [to, setTo] = useState<FleetPlaceDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: availability, isLoading: loadingCars } = useFleetAvailability(open ? bookingDate : undefined);
  const { data: drivers } = useFleetDrivers({ isActive: true, limit: 100 });
  const { location: userLocation } = useUserLocation();
  // Drop suggestions favour the area around the pickup once it has real coordinates.
  const fromPoint =
    from?.latitude != null && from?.longitude != null
      ? { latitude: from.latitude, longitude: from.longitude }
      : null;

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setDriverTouched(Boolean(booking));
    if (booking) {
      setBookingDate(booking.bookingDate);
      setType(booking.type);
      setTripType(booking.tripType);
      setCarId(booking.car.id);
      setDriverId(booking.driver.id);
      setFrom(booking.from);
      setTo(booking.to);
      reset({
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        startTime: booking.startTime ?? '',
        endTime: booking.endTime ?? '',
        returnTime: booking.returnTime ?? '',
        price: String(booking.price),
        notes: booking.notes ?? '',
      });
    } else if (returnFor) {
      // The car is empty at the drop point: start there, heading back where it came from.
      const slot = suggestReturnSlot();
      setDriverTouched(true);
      setBookingDate(days[0].value);
      setType(FleetBookingType.TIME_SLOT);
      setTripType(FleetTripType.ONE_WAY);
      setCarId(returnFor.car.id);
      setDriverId(returnFor.driver.id);
      setFrom(returnFor.to);
      setTo(returnFor.from);
      reset({ customerName: '', customerPhone: '', startTime: slot.start, endTime: slot.end, returnTime: '', price: '', notes: '' });
    } else {
      setBookingDate(initialDate ?? days[0].value);
      setType(FleetBookingType.FULL_DAY);
      setTripType(FleetTripType.ONE_WAY);
      setCarId(initialCarId ?? '');
      setDriverId('');
      setFrom(null);
      setTo(null);
      reset({ customerName: '', customerPhone: '', startTime: '', endTime: '', returnTime: '', price: '', notes: '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, booking, returnFor, initialDate, initialCarId, reset]);

  const startTime = watch('startTime');
  const endTime = watch('endTime');
  const slot = useMemo(() => ({ type, startTime, endTime }), [type, startTime, endTime]);

  const dateOptions = useMemo(() => {
    const opts = days.map((d) => ({ value: d.value, label: d.label, sub: d.sub }));
    if (booking && !opts.some((o) => o.value === booking.bookingDate)) {
      opts.unshift({ value: booking.bookingDate, label: 'Booked for', sub: formatFleetDate(booking.bookingDate) });
    }
    return opts;
  }, [days, booking]);

  const carRows = useMemo(
    () =>
      (availability?.cars ?? [])
        .filter((s) => s.car.isActive || s.car.id === booking?.car.id)
        .map((s) => ({ ...s, clash: findClash(s.bookings, slot, booking?.id) })),
    [availability, slot, booking],
  );

  // Pre-fill the car's usual driver until the admin picks one by hand.
  useEffect(() => {
    if (driverTouched || !carId) return;
    const car = carRows.find((r) => r.car.id === carId)?.car;
    if (car) setDriverId(car.defaultDriverId ?? '');
  }, [carId, carRows, driverTouched]);

  const allBookingsThatDay = useMemo(() => (availability?.cars ?? []).flatMap((s) => s.bookings), [availability]);
  const driverOptions = (drivers?.items ?? []).map((d) => {
    const clash = findClash(
      allBookingsThatDay.filter((b) => b.driver.id === d.id),
      slot,
      booking?.id,
    );
    return { value: d.id, label: `${d.name}${clash ? ` — busy (${formatSlot(clash)})` : ''}` };
  });
  if (booking && !driverOptions.some((o) => o.value === booking.driver.id)) {
    driverOptions.push({ value: booking.driver.id, label: `${booking.driver.name} (inactive)` });
  }

  const e = formState.errors;
  const isToday = bookingDate === days[0].value;

  const submit = handleSubmit((v) => {
    setFormError(null);
    if (!carId) return setFormError('Choose a car.');
    if (!driverId) return setFormError('Choose a driver for this booking.');
    if (!from?.address || from.address.trim().length < 3) return setFormError('Enter the pickup (from) location.');
    if (!to?.address || to.address.trim().length < 3) return setFormError('Enter the drop (to) location.');
    if (type === FleetBookingType.TIME_SLOT) {
      if (!v.startTime || !v.endTime) return setFormError('Enter the start and end time.');
      if (v.endTime <= v.startTime) return setFormError('End time must be after start time.');
      if (isToday && v.startTime <= toFleetTime(new Date())) return setFormError('Start time has already passed today.');
    }
    if (tripType === FleetTripType.ROUND_TRIP) {
      if (!v.returnTime) return setFormError('Enter the return time for the round trip.');
      if (type === FleetBookingType.TIME_SLOT && (v.returnTime <= v.startTime || v.returnTime >= v.endTime)) {
        return setFormError(`Return time must be between ${v.startTime} and ${v.endTime}.`);
      }
      if (isToday && v.returnTime <= toFleetTime(new Date())) return setFormError('Return time has already passed today.');
    }
    const clash = carRows.find((r) => r.car.id === carId)?.clash;
    if (clash) return setFormError(`This car is already booked (${clash.bookingNumber}, ${formatSlot(clash)}).`);

    onSubmit({
      carId,
      driverId,
      customerName: v.customerName.trim(),
      customerPhone: v.customerPhone.trim(),
      from: { address: from.address.trim(), latitude: from.latitude ?? null, longitude: from.longitude ?? null },
      to: { address: to.address.trim(), latitude: to.latitude ?? null, longitude: to.longitude ?? null },
      bookingDate,
      type,
      startTime: type === FleetBookingType.TIME_SLOT ? v.startTime : null,
      endTime: type === FleetBookingType.TIME_SLOT ? v.endTime : null,
      price: Number(v.price),
      notes: v.notes.trim() || null,
      tripType,
      returnTime: tripType === FleetTripType.ROUND_TRIP ? v.returnTime : null,
      ...(returnFor && { returnForBookingId: returnFor.id }),
    });
  });

  const segment = (active: boolean) =>
    cn(
      'flex flex-1 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition',
      active ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300',
    );

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        booking
          ? `Edit booking ${booking.bookingNumber}`
          : returnFor
            ? `Book a return customer · ${returnFor.car.plateNumber}`
            : 'New fleet booking'
      }
      description={
        returnFor
          ? `${returnFor.driver.name} is empty at ${shortAddress(returnFor.to.address)}. Fill the ride back.`
          : 'Rent one of your own cars with your driver — for today or tomorrow only.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="dark" loading={loading} onClick={submit}>
            {booking ? 'Save changes' : 'Confirm booking'}
          </Button>
        </>
      }
    >
      <form className="space-y-5" onSubmit={(ev) => ev.preventDefault()}>
        {/* Customer */}
        <section className="grid gap-4 sm:grid-cols-2">
          <Input label="Customer name" placeholder="Walk-in customer" error={e.customerName?.message} {...register('customerName', { required: 'Required', minLength: { value: 2, message: 'Too short' } })} />
          <Input
            label="Customer phone"
            type="tel"
            placeholder="+919812345678"
            error={e.customerPhone?.message}
            {...register('customerPhone', { required: 'Required', pattern: { value: /^\+?[0-9]{10,15}$/, message: '10–15 digits, optional +' } })}
          />
        </section>

        {/* When */}
        <section className="space-y-3">
          <p className="label mb-0">Date</p>
          <div className="flex gap-2">
            {dateOptions.map((d) => (
              <button key={d.value} type="button" className={segment(bookingDate === d.value)} onClick={() => setBookingDate(d.value)}>
                <CalendarDays className="h-4 w-4 shrink-0" />
                <span>
                  <span className="block text-sm font-semibold">{d.label}</span>
                  <span className={cn('block text-xs', bookingDate === d.value ? 'text-ink-300' : 'text-ink-400')}>{d.sub}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="label mb-0">Booking type</p>
          <div className="flex gap-2">
            <button type="button" className={segment(type === FleetBookingType.FULL_DAY)} onClick={() => setType(FleetBookingType.FULL_DAY)}>
              <CalendarDays className="h-4 w-4 shrink-0" />
              <span className="text-sm font-semibold">Full day</span>
            </button>
            <button type="button" className={segment(type === FleetBookingType.TIME_SLOT)} onClick={() => setType(FleetBookingType.TIME_SLOT)}>
              <CalendarClock className="h-4 w-4 shrink-0" />
              <span className="text-sm font-semibold">Time slot</span>
            </button>
          </div>
          {type === FleetBookingType.TIME_SLOT && (
            <div className="grid grid-cols-2 gap-4">
              <Input label="Start time" type="time" {...register('startTime')} />
              <Input label="End time" type="time" {...register('endTime')} />
            </div>
          )}
          <p className="label mb-0">Trip</p>
          <div className="flex gap-2">
            <button type="button" className={segment(tripType === FleetTripType.ONE_WAY)} onClick={() => setTripType(FleetTripType.ONE_WAY)}>
              <MoveRight className="h-4 w-4 shrink-0" />
              <span>
                <span className="block text-sm font-semibold">One way</span>
                <span className={cn('block text-xs', tripType === FleetTripType.ONE_WAY ? 'text-ink-300' : 'text-ink-400')}>Driver reports the drop</span>
              </span>
            </button>
            <button type="button" className={segment(tripType === FleetTripType.ROUND_TRIP)} onClick={() => setTripType(FleetTripType.ROUND_TRIP)}>
              <Repeat className="h-4 w-4 shrink-0" />
              <span>
                <span className="block text-sm font-semibold">Round trip</span>
                <span className={cn('block text-xs', tripType === FleetTripType.ROUND_TRIP ? 'text-ink-300' : 'text-ink-400')}>Driver waits &amp; brings back</span>
              </span>
            </button>
          </div>
          {tripType === FleetTripType.ROUND_TRIP && (
            <Input
              label="Return time"
              type="time"
              hint="When the customer leaves the destination to come back"
              wrapperClassName="sm:w-1/2"
              {...register('returnTime')}
            />
          )}
        </section>

        {/* Car */}
        <section>
          <p className="label">Car</p>
          {loadingCars ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          ) : carRows.length === 0 ? (
            <Alert tone="warning">No active cars in your fleet. Add one under Fleet cars first.</Alert>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {carRows.map(({ car, clash, bookings }) => {
                const selected = carId === car.id;
                const others = bookings.filter((b) => b.id !== booking?.id && b.status !== 'COMPLETED');
                return (
                  <button
                    key={car.id}
                    type="button"
                    disabled={!!clash}
                    onClick={() => setCarId(car.id)}
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-3 text-left transition',
                      selected ? 'border-ink-900 ring-2 ring-ink-900' : 'border-ink-200 hover:border-ink-300',
                      clash && 'cursor-not-allowed bg-ink-50 opacity-60',
                    )}
                  >
                    <Car className={cn('mt-0.5 h-5 w-5 shrink-0', selected ? 'text-ink-900' : 'text-ink-400')} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink-900">
                        {car.make} {car.model}
                      </span>
                      <span className="block text-xs text-ink-500">
                        <span className="font-mono">{car.plateNumber}</span> · {humanize(car.type)} · {car.seats} seats
                      </span>
                      <span className={cn('mt-1 flex items-center gap-1 text-xs font-medium', clash ? 'text-red-600' : 'text-emerald-700')}>
                        {clash ? <XCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        {clash
                          ? `Booked ${formatSlot(clash).toLowerCase()}`
                          : others.length
                            ? `Free · also booked ${others.map(formatSlot).join(', ')}`
                            : 'Free'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <Select
          label="Driver"
          placeholder="— Choose a driver —"
          options={driverOptions}
          value={driverId}
          hint="Defaults to the car’s usual driver"
          onChange={(ev) => {
            setDriverId(ev.target.value);
            setDriverTouched(true);
          }}
        />

        {/* Route */}
        <section className="grid gap-4 sm:grid-cols-2">
          <LocationSearchField
            label="From (pickup)"
            marker="A"
            value={toFieldValue(from)}
            onChange={(v) => setFrom(v)}
            onQueryChange={(text) => setFrom(text ? { address: text, latitude: null, longitude: null } : null)}
            near={userLocation ?? undefined}
            placeholder="Pickup address"
          />
          <LocationSearchField
            label="To (drop)"
            marker="B"
            value={toFieldValue(to)}
            onChange={(v) => setTo(v)}
            onQueryChange={(text) => setTo(text ? { address: text, latitude: null, longitude: null } : null)}
            near={fromPoint ?? userLocation ?? undefined}
            placeholder="Drop address"
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Price (₹)"
            type="number"
            step="1"
            min="1"
            placeholder="2500"
            error={e.price?.message}
            {...register('price', { required: 'Required', min: { value: 1, message: 'Must be greater than 0' } })}
          />
          <Textarea label="Notes" placeholder="Optional — e.g. return trip, luggage" className="min-h-[44px]" {...register('notes')} />
        </section>

        {formError && <Alert tone="danger">{formError}</Alert>}
      </form>
    </Modal>
  );
}
