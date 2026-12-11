'use client';

import { Button } from '@/components/taxi/ui';
import {
  CreateFleetBookingModel,
  FLEET_EDITABLE_STATUSES,
  FleetAvailabilityDto,
  FleetBookingDto,
  FleetCarDto,
  FleetTripType,
  FleetTripTypeEnum,
  fleetNowTime,
  fleetToday,
} from '@cms/types';
import { CalendarClock, CalendarDays, Car, CheckCircle2, MoveRight, Repeat, X, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useFleetAvailability, useFleetCarOptions, useFleetDriverOptions } from '@/hooks/service-hooks/useFleetService';
import { fleetDays, fleetTime, formatFleetDate } from './fleet-ui';

/*
 * The counter booking form, as a dialog over the bookings screen.
 *
 * Three ways in, one form: a fresh booking (optionally with the car pre-picked from the
 * schedule), an edit of a CONFIRMED booking, and the return leg of a one-way trip - the
 * draft for that comes from the API already reversed, so this form just shows it.
 *
 * The deep rules (horizon, slot maths, round-trip windows) live in the shared Zod
 * validator and run on the API; the checks here repeat only the ones worth catching
 * before a round trip to the server, in the same words.
 */

export interface BookingFormState {
  customerName: string;
  customerPhone: string;
  bookingDate: string;
  isFullDay: boolean;
  startTime: string;
  endTime: string;
  tripType: FleetTripType;
  returnTime: string;
  carId: string;
  driverId: string;
  fromAddress: string;
  toAddress: string;
  price: string;
  notes: string;
}

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

const blank = (): BookingFormState => ({
  customerName: '',
  customerPhone: '',
  bookingDate: fleetToday(),
  isFullDay: true,
  startTime: '',
  endTime: '',
  tripType: FleetTripTypeEnum.OneWay,
  returnTime: '',
  carId: '',
  driverId: '',
  fromAddress: '',
  toAddress: '',
  price: '',
  notes: '',
});

const fromBooking = (b: FleetBookingDto): BookingFormState => ({
  customerName: b.customerName,
  customerPhone: b.customerPhone,
  bookingDate: typeof b.bookingDate === 'string' ? b.bookingDate.slice(0, 10) : b.bookingDate.toISOString().slice(0, 10),
  isFullDay: b.isFullDay,
  startTime: b.isFullDay ? '' : fleetTime(b.slotStart),
  endTime: b.isFullDay ? '' : fleetTime(b.slotEnd),
  tripType: b.tripType,
  returnTime: b.returnAt ? fleetTime(b.returnAt) : '',
  carId: String(b.car.carId),
  driverId: String(b.car.driverId),
  fromAddress: b.fromAddress,
  toAddress: b.toAddress,
  price: String(b.price),
  notes: b.notes ?? '',
});

const fromDraft = (d: CreateFleetBookingModel): BookingFormState => ({
  customerName: '',
  customerPhone: '',
  bookingDate: d.bookingDate,
  isFullDay: d.isFullDay ?? false,
  startTime: d.startTime ?? '',
  endTime: d.endTime ?? '',
  tripType: d.tripType ?? FleetTripTypeEnum.OneWay,
  returnTime: d.returnTime ?? '',
  carId: String(d.carId),
  driverId: d.driverId != null ? String(d.driverId) : '',
  fromAddress: d.fromAddress,
  toAddress: d.toAddress,
  price: '',
  notes: d.notes ?? '',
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
  const [form, setForm] = useState<BookingFormState>(blank());
  const [driverTouched, setDriverTouched] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setProblem(null);
    if (booking) {
      setForm(fromBooking(booking));
      setDriverTouched(true);
    } else if (returnDraft) {
      setForm(fromDraft(returnDraft));
      setDriverTouched(true);
    } else {
      setForm({ ...blank(), bookingDate: initialDate ?? fleetToday(), carId: initialCarId != null ? String(initialCarId) : '' });
      setDriverTouched(false);
    }
  }, [open, booking, returnDraft, initialCarId, initialDate]);

  const cars = useFleetCarOptions();
  const drivers = useFleetDriverOptions();

  const timesKnown = form.isFullDay || (HH_MM.test(form.startTime) && HH_MM.test(form.endTime) && form.startTime < form.endTime);
  const availability = useFleetAvailability(
    open && timesKnown
      ? {
          date: form.bookingDate,
          isFullDay: form.isFullDay,
          startTime: form.isFullDay ? undefined : form.startTime,
          endTime: form.isFullDay ? undefined : form.endTime,
        }
      : null
  );

  const availabilityByCar = useMemo(() => {
    const map = new Map<number, FleetAvailabilityDto>();
    for (const row of availability.data ?? []) map.set(row.carId, row);
    return map;
  }, [availability.data]);

  const carRows: FleetCarDto[] = cars.data?.data ?? [];
  const selectedCar = carRows.find((c) => String(c.id) === form.carId) ?? null;

  // Pre-fill the car's usual driver until the office picks one by hand.
  useEffect(() => {
    if (driverTouched || !selectedCar) return;
    setForm((f) => ({ ...f, driverId: selectedCar.defaultDriverId != null ? String(selectedCar.defaultDriverId) : '' }));
  }, [selectedCar, driverTouched]);

  const dateOptions = useMemo(() => {
    const options = fleetDays();
    if (booking) {
      const bookedFor = typeof booking.bookingDate === 'string' ? booking.bookingDate.slice(0, 10) : booking.bookingDate.toISOString().slice(0, 10);
      if (!options.some((o) => o.value === bookedFor)) options.unshift({ value: bookedFor, label: 'Booked for', sub: formatFleetDate(bookedFor) });
    }
    return options;
  }, [booking]);

  if (!open) return null;

  /** A car is free when nothing blocks it - or when the only thing in the way is the booking being edited. */
  const clashOf = (carId: number): FleetAvailabilityDto | null => {
    const row = availabilityByCar.get(carId);
    if (!row || row.isAvailable) return null;
    if (booking && row.conflictReference === booking.reference) return null;
    return row;
  };

  const isToday = form.bookingDate === fleetToday();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setProblem(null);

    if (!form.carId) return setProblem('Choose a car.');
    if (form.customerName.trim().length < 2) return setProblem("Enter the customer's name.");
    if (!/^[0-9+\-\s()]{7,20}$/.test(form.customerPhone.trim())) return setProblem('Enter a phone number of 7-20 digits.');
    if (form.fromAddress.trim().length < 3) return setProblem('Enter where the trip starts.');
    if (form.toAddress.trim().length < 3) return setProblem('Enter where the trip ends.');
    if (!form.isFullDay) {
      if (!HH_MM.test(form.startTime) || !HH_MM.test(form.endTime)) return setProblem('Enter the start and end time, or book the full day.');
      if (form.endTime <= form.startTime) return setProblem('The end time must be after the start time.');
      if (isToday && form.startTime <= fleetNowTime()) return setProblem('The start time has already passed today.');
    }
    if (form.tripType === FleetTripTypeEnum.RoundTrip) {
      if (!HH_MM.test(form.returnTime)) return setProblem('A round trip needs a return time.');
      if (!form.isFullDay && (form.returnTime < form.startTime || form.returnTime > form.endTime)) {
        return setProblem(`The return time must fall between ${form.startTime} and ${form.endTime}.`);
      }
      if (isToday && form.returnTime <= fleetNowTime()) return setProblem('The return time has already passed today.');
    }
    const price = Number(form.price);
    if (!Number.isFinite(price) || price <= 0) return setProblem('Enter the agreed price.');
    const clash = clashOf(Number(form.carId));
    if (clash) return setProblem(`That car is already booked (${clash.conflictReference ?? 'another rental'}).`);

    onSubmit({
      carId: Number(form.carId),
      driverId: form.driverId ? Number(form.driverId) : null,
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim(),
      fromAddress: form.fromAddress.trim(),
      toAddress: form.toAddress.trim(),
      tripType: form.tripType,
      bookingDate: form.bookingDate,
      isFullDay: form.isFullDay,
      startTime: form.isFullDay ? null : form.startTime,
      endTime: form.isFullDay ? null : form.endTime,
      returnTime: form.tripType === FleetTripTypeEnum.RoundTrip ? form.returnTime : null,
      price,
      notes: form.notes.trim() || null,
      // The draft names the one-way trip this return leg is sold against; keep that tie.
      ...(returnDraft?.returnForBookingId ? { returnForBookingId: returnDraft.returnForBookingId } : {}),
    });
  };

  const segment = (active: boolean) =>
    `flex flex-1 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
      active ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-900/40 p-4 sm:py-10" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink-900">
              {booking
                ? `Edit booking ${booking.reference}`
                : returnOf
                  ? `Book a return customer - ${returnOf.registrationNumber}`
                  : 'New fleet booking'}
            </h2>
            <p className="mt-0.5 text-sm text-ink-500">
              {returnOf
                ? `${returnOf.driverName} is empty at ${returnOf.emptyAt}. Fill the ride back.`
                : 'Rent one of the company cars with its driver - today or tomorrow only.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form className="space-y-5 px-6 py-5" onSubmit={submit}>
          <section className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer name" required>
              <input
                className={inputClass}
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                maxLength={100}
              />
            </Field>
            <Field label="Customer phone" required>
              <input
                className={inputClass}
                type="tel"
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                placeholder="+91 98123 45678"
                maxLength={20}
              />
            </Field>
          </section>

          <section className="space-y-3">
            <p className="text-sm font-medium text-ink-700">Date</p>
            <div className="flex gap-2">
              {dateOptions.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  className={segment(form.bookingDate === d.value)}
                  onClick={() => setForm({ ...form, bookingDate: d.value })}
                >
                  <CalendarDays className="h-4 w-4 shrink-0" />
                  <span>
                    <span className="block text-sm font-semibold">{d.label}</span>
                    <span className={`block text-xs ${form.bookingDate === d.value ? 'text-ink-300' : 'text-ink-400'}`}>{d.sub}</span>
                  </span>
                </button>
              ))}
            </div>

            <p className="text-sm font-medium text-ink-700">Booking window</p>
            <div className="flex gap-2">
              <button type="button" className={segment(form.isFullDay)} onClick={() => setForm({ ...form, isFullDay: true })}>
                <CalendarDays className="h-4 w-4 shrink-0" />
                <span className="text-sm font-semibold">Full day</span>
              </button>
              <button type="button" className={segment(!form.isFullDay)} onClick={() => setForm({ ...form, isFullDay: false })}>
                <CalendarClock className="h-4 w-4 shrink-0" />
                <span className="text-sm font-semibold">Time slot</span>
              </button>
            </div>
            {!form.isFullDay && (
              <div className="grid grid-cols-2 gap-4">
                <Field label="Start time" required>
                  <input
                    className={inputClass}
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  />
                </Field>
                <Field label="End time" required>
                  <input className={inputClass} type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
                </Field>
              </div>
            )}

            <p className="text-sm font-medium text-ink-700">Trip</p>
            <div className="flex gap-2">
              <button
                type="button"
                className={segment(form.tripType === FleetTripTypeEnum.OneWay)}
                onClick={() => setForm({ ...form, tripType: FleetTripTypeEnum.OneWay })}
              >
                <MoveRight className="h-4 w-4 shrink-0" />
                <span>
                  <span className="block text-sm font-semibold">One way</span>
                  <span className={`block text-xs ${form.tripType === FleetTripTypeEnum.OneWay ? 'text-ink-300' : 'text-ink-400'}`}>
                    Driver reports the drop
                  </span>
                </span>
              </button>
              <button
                type="button"
                className={segment(form.tripType === FleetTripTypeEnum.RoundTrip)}
                onClick={() => setForm({ ...form, tripType: FleetTripTypeEnum.RoundTrip })}
              >
                <Repeat className="h-4 w-4 shrink-0" />
                <span>
                  <span className="block text-sm font-semibold">Round trip</span>
                  <span className={`block text-xs ${form.tripType === FleetTripTypeEnum.RoundTrip ? 'text-ink-300' : 'text-ink-400'}`}>
                    Driver waits and brings them back
                  </span>
                </span>
              </button>
            </div>
            {form.tripType === FleetTripTypeEnum.RoundTrip && (
              <div className="sm:w-1/2">
                <Field label="Return time" required>
                  <input
                    className={inputClass}
                    type="time"
                    value={form.returnTime}
                    onChange={(e) => setForm({ ...form, returnTime: e.target.value })}
                  />
                </Field>
                <p className="mt-1 text-xs text-ink-500">When the customer leaves the destination to come back.</p>
              </div>
            )}
          </section>

          <section>
            <p className="mb-2 text-sm font-medium text-ink-700">Car</p>
            {carRows.length === 0 ? (
              <p className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-ink-700">
                No active cars in the fleet. Add one under Fleet Cars first.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {carRows.map((car) => {
                  const selected = form.carId === String(car.id);
                  const clash = clashOf(car.id);
                  const checked = timesKnown && availability.isSuccess;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      disabled={Boolean(clash)}
                      onClick={() => setForm({ ...form, carId: String(car.id) })}
                      className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                        selected ? 'border-ink-900 ring-2 ring-ink-900' : 'border-ink-200 hover:border-ink-300'
                      } ${clash ? 'cursor-not-allowed bg-ink-50 opacity-60' : ''}`}
                    >
                      <Car className={`mt-0.5 h-5 w-5 shrink-0 ${selected ? 'text-ink-900' : 'text-ink-400'}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-900">
                          {[car.make, car.model].filter(Boolean).join(' ') || car.registrationNumber}
                        </span>
                        <span className="block text-xs text-ink-500">
                          <span className="font-mono">{car.registrationNumber}</span> - {car.seatingCapacity} seats
                        </span>
                        {checked ? (
                          <span className={`mt-1 flex items-center gap-1 text-xs font-medium ${clash ? 'text-red-600' : 'text-emerald-700'}`}>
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
          </section>

          <Field label="Driver" required>
            <select
              className={inputClass}
              value={form.driverId}
              onChange={(e) => {
                setDriverTouched(true);
                setForm({ ...form, driverId: e.target.value });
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
          </Field>

          <section className="grid gap-4 sm:grid-cols-2">
            <Field label="From (pickup)" required>
              <input
                className={inputClass}
                value={form.fromAddress}
                onChange={(e) => setForm({ ...form, fromAddress: e.target.value })}
                maxLength={500}
              />
            </Field>
            <Field label="To (drop)" required>
              <input
                className={inputClass}
                value={form.toAddress}
                onChange={(e) => setForm({ ...form, toAddress: e.target.value })}
                maxLength={500}
              />
            </Field>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <Field label="Price (Rs.)" required>
              <input
                className={inputClass}
                type="number"
                min={1}
                step="1"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="2500"
              />
            </Field>
            <Field label="Notes">
              <textarea
                className={inputClass}
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                maxLength={2000}
              />
            </Field>
          </section>

          {(problem ?? serverError) && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {problem ?? serverError}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              {booking ? 'Save changes' : 'Confirm booking'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

const inputClass =
  'w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-200';

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-ink-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </label>
  );
}

/** Whether the screen should offer Edit for this booking. */
export const isEditable = (b: FleetBookingDto): boolean => FLEET_EDITABLE_STATUSES.includes(b.status);
