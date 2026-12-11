'use client';
import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useCreateBooking, useGetBookingById, useQuoteFare, useUpdateBooking } from '@/hooks/service-hooks/useBookingService';
import { useGetAllVehicleTypes } from '@/hooks/service-hooks/useVehicleTypeService';
import useUnsavedChangesWarning from '@/hooks/use-unsaved-changes-warning';
import { zodResolver } from '@/lib/zod-resolver';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import {
  BookingDto,
  bookingFields,
  BookingSourceEnum,
  CreateBookingModel,
  PAYMENT_MODE_LABELS,
  PaymentMode,
  PaymentModeEnum,
  TRIP_TYPE_LABELS,
  TripType,
  TripTypeEnum,
} from '@cms/types';
import { ArrowLeft, CalendarCheck, Loader2, Route } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FieldErrors, useForm } from 'react-hook-form';
import DispatchPanel from './dispatch-panel';
import FarePanel from './fare-panel';
import PassengersPanel from './passengers-panel';
import PlaceInput from './place-input';

/**
 * `<input type="datetime-local">` speaks `yyyy-MM-ddTHH:mm` in *local* time and nothing
 * else. `toISOString()` would shift the value by the timezone offset, which on a booking
 * form means a pickup silently moving by hours, so the parts are assembled by hand.
 */
const toLocalInput = (value: Date | string | null | undefined): string => {
  if (!value) return '';
  const date = new Date(value);
  if (isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** An hour from now, rounded to the next quarter: a sane default for a phone booking. */
const defaultPickup = (): string => {
  const date = new Date();
  date.setHours(date.getHours() + 1);
  date.setMinutes(Math.ceil(date.getMinutes() / 15) * 15, 0, 0);
  return toLocalInput(date);
};

const DEFAULT_VALUES: CreateBookingModel = {
  tripType: TripTypeEnum.OneWay,
  source: BookingSourceEnum.Admin,
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  pickupAddress: '',
  pickupLandmark: '',
  dropAddress: '',
  dropLandmark: '',
  pickupAt: defaultPickup(),
  returnAt: null,
  durationHours: null,
  estimatedDistanceKm: null,
  estimatedDurationMinutes: null,
  passengerCount: 1,
  passengers: [],
  luggageCount: 0,
  flightNumber: '',
  vehicleTypeId: 0,
  baseFare: 0,
  distanceFare: 0,
  waitingCharge: 0,
  nightSurcharge: 0,
  tollCharge: 0,
  parkingCharge: 0,
  extraCharge: 0,
  discountAmount: 0,
  taxAmount: 0,
  advancePaid: 0,
  paymentMode: PaymentModeEnum.Cash,
  specialInstructions: '',
  internalNotes: '',
};

/** Which tab a field lives on, so a validation error can open the tab that holds it. */
const FIELD_TABS: Record<string, string> = {
  tripType: 'trip',
  pickupAddress: 'trip',
  pickupLandmark: 'trip',
  dropAddress: 'trip',
  dropLandmark: 'trip',
  pickupAt: 'trip',
  returnAt: 'trip',
  durationHours: 'trip',
  estimatedDistanceKm: 'trip',
  estimatedDurationMinutes: 'trip',
  vehicleTypeId: 'trip',
  flightNumber: 'trip',
  customerName: 'customer',
  customerPhone: 'customer',
  customerEmail: 'customer',
  passengers: 'customer',
  passengerCount: 'customer',
  luggageCount: 'customer',
  specialInstructions: 'customer',
  internalNotes: 'customer',
  baseFare: 'fare',
  distanceFare: 'fare',
  nightSurcharge: 'fare',
  waitingCharge: 'fare',
  tollCharge: 'fare',
  parkingCharge: 'fare',
  extraCharge: 'fare',
  discountAmount: 'fare',
  taxAmount: 'fare',
  advancePaid: 'fare',
  paymentMode: 'fare',
};

function dtoToValues(booking: BookingDto): CreateBookingModel {
  return {
    tripType: booking.tripType,
    source: booking.source,
    customerName: booking.customerName,
    customerPhone: booking.customerPhone,
    customerEmail: booking.customerEmail ?? '',
    pickupAddress: booking.pickupAddress,
    pickupLandmark: booking.pickupLandmark ?? '',
    pickupLatitude: booking.pickupLatitude,
    pickupLongitude: booking.pickupLongitude,
    dropAddress: booking.dropAddress ?? '',
    dropLandmark: booking.dropLandmark ?? '',
    dropLatitude: booking.dropLatitude,
    dropLongitude: booking.dropLongitude,
    pickupAt: toLocalInput(booking.pickupAt),
    returnAt: booking.returnAt ? toLocalInput(booking.returnAt) : null,
    durationHours: booking.durationHours,
    estimatedDistanceKm: booking.estimatedDistanceKm,
    estimatedDurationMinutes: booking.estimatedDurationMinutes,
    actualDistanceKm: booking.actualDistanceKm,
    passengerCount: booking.passengerCount,
    passengers: booking.passengers.map((passenger) => ({
      fullName: passenger.fullName,
      phone: passenger.phone ?? '',
      adultCount: passenger.adultCount,
      childCount: passenger.childCount,
      infantCount: passenger.infantCount,
      seatsRequired: passenger.seatsRequired,
      notes: passenger.notes ?? '',
      isPrimary: passenger.isPrimary,
    })),
    luggageCount: booking.luggageCount,
    flightNumber: booking.flightNumber ?? '',
    vehicleTypeId: booking.vehicleTypeId,
    baseFare: booking.baseFare,
    distanceFare: booking.distanceFare,
    waitingCharge: booking.waitingCharge,
    nightSurcharge: booking.nightSurcharge,
    tollCharge: booking.tollCharge,
    parkingCharge: booking.parkingCharge,
    extraCharge: booking.extraCharge,
    discountAmount: booking.discountAmount,
    taxAmount: booking.taxAmount,
    advancePaid: booking.advancePaid,
    paymentMode: booking.paymentMode,
    specialInstructions: booking.specialInstructions ?? '',
    internalNotes: booking.internalNotes ?? '',
  };
}

interface BookingEditorProps {
  /** 0 renders the create form; any other id edits that booking. */
  id: number;
}

const TABS = [
  { value: 'trip', label: 'Trip' },
  { value: 'customer', label: 'Customer' },
  { value: 'fare', label: 'Fare' },
  { value: 'dispatch', label: 'Dispatch' },
];

export default function BookingEditor({ id }: BookingEditorProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const router = useRouter();
  const isEdit = id > 0;

  const bookingQuery = useGetBookingById(id, isEdit);
  const createMutation = useCreateBooking();
  const updateMutation = useUpdateBooking();
  const quoteMutation = useQuoteFare();
  const vehicleTypesQuery = useGetAllVehicleTypes({ showAllRecords: true });

  const [tab, setTab] = useState('trip');
  const [measuring, setMeasuring] = useState(false);

  const form = useForm<CreateBookingModel>({
    resolver: zodResolver(bookingFields),
    defaultValues: DEFAULT_VALUES,
  });

  const booking = bookingQuery.data?.data?.data;
  useEffect(() => {
    if (!booking) return;
    form.reset(dtoToValues(booking));
  }, [booking, form]);

  const isSaving = createMutation.isPending || updateMutation.isPending;
  useUnsavedChangesWarning(form.formState.isDirty && !isSaving);

  const tripType = form.watch('tripType');
  const vehicleTypeId = form.watch('vehicleTypeId');
  const estimatedDistanceKm = form.watch('estimatedDistanceKm');

  const vehicleTypes = vehicleTypesQuery.data?.data?.data?.data ?? [];
  const isAirport = tripType === TripTypeEnum.AirportPickup || tripType === TripTypeEnum.AirportDrop;
  const isHourly = tripType === TripTypeEnum.Hourly;
  const isRoundTrip = tripType === TripTypeEnum.RoundTrip;

  const pickupLatitude = form.watch('pickupLatitude');
  const pickupLongitude = form.watch('pickupLongitude');
  const dropLatitude = form.watch('dropLatitude');
  const dropLongitude = form.watch('dropLongitude');
  const canMeasure = pickupLatitude != null && pickupLongitude != null && dropLatitude != null && dropLongitude != null;

  /**
   * Road distance between the two pinned points, via the Mappls proxy.
   *
   * It fills the estimate rather than locking it: the figure is what the fare is quoted
   * against, and a dispatcher who knows the route is shorter must still be able to say so.
   */
  const measure = async () => {
    if (!canMeasure) return;
    setMeasuring(true);
    try {
      const params = new URLSearchParams({
        fromLat: String(pickupLatitude),
        fromLng: String(pickupLongitude),
        toLat: String(dropLatitude),
        toLng: String(dropLongitude),
      });
      const response = await fetch(`/api/mappls/distance?${params.toString()}`);
      const payload = (await response.json()) as { success: boolean; message?: string; data?: { distanceKm: number; durationMinutes: number } };

      if (!response.ok || !payload.success || !payload.data) {
        toast({ variant: 'destructive', title: 'Could not measure the route', description: <span>{payload.message ?? 'Map lookup failed.'}</span> });
        return;
      }

      form.setValue('estimatedDistanceKm', payload.data.distanceKm, { shouldDirty: true });
      if (payload.data.durationMinutes > 0) form.setValue('estimatedDurationMinutes', payload.data.durationMinutes, { shouldDirty: true });
      toast({ variant: 'success', title: `${payload.data.distanceKm} km by road`, description: <span>Quote the fare to price it.</span> });
    } catch {
      toast({ variant: 'destructive', title: 'Could not reach the map service' });
    } finally {
      setMeasuring(false);
    }
  };

  const onInvalid = (errors: FieldErrors<CreateBookingModel>) => {
    const firstField = Object.keys(errors)[0];
    if (firstField && FIELD_TABS[firstField]) setTab(FIELD_TABS[firstField]);
    toast({ variant: 'destructive', title: 'Fix the highlighted fields before saving' });
  };

  // The quote fills the three fare lines the price card drives and leaves the rest alone,
  // so a toll or a discount already keyed in is not wiped by asking for a price.
  const quote = async () => {
    const response = await quoteMutation.mutateAsync({
      vehicleTypeId: Number(vehicleTypeId),
      estimatedDistanceKm: Number(estimatedDistanceKm) || 0,
      estimatedDurationMinutes: form.getValues('estimatedDurationMinutes') ?? null,
      pickupAt: form.getValues('pickupAt'),
    });

    if (response && response.status === 200 && response.data.data) {
      const quoted = response.data.data;
      form.setValue('baseFare', quoted.baseFare, { shouldDirty: true });
      form.setValue('distanceFare', quoted.distanceFare, { shouldDirty: true });
      form.setValue('nightSurcharge', quoted.nightSurcharge, { shouldDirty: true });
      toast({
        variant: 'success',
        title: 'Fare quoted',
        description: <span>{quoted.minimumFareApplied ? 'The class minimum fare was applied.' : 'Adjust any line by hand if you need to.'}</span>,
      });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not quote a fare', description: <span>{error}</span> });
    }
  };

  const save = form.handleSubmit(async (values) => {
    const model: CreateBookingModel = {
      ...values,
      // A datetime-local string has no zone; `new Date()` reads it as local time, which is
      // what the dispatcher typed, and the ISO string sent on is the correct instant.
      pickupAt: new Date(values.pickupAt).toISOString(),
      returnAt: values.returnAt ? new Date(values.returnAt).toISOString() : null,
      vehicleTypeId: Number(values.vehicleTypeId),
    };

    const response = isEdit ? await updateMutation.mutateAsync({ id, model }) : await createMutation.mutateAsync(model);
    if (response && (response.status === 200 || response.status === 201) && response.data.data) {
      const saved = response.data.data;
      toast({ variant: 'success', title: `${saved.bookingNumber} ${isEdit ? 'saved' : 'created'}` });
      form.reset(dtoToValues(saved));
      if (!isEdit) router.replace(`/admin/bookings/${saved.id}`);
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not save the booking', description: <span>{error}</span> });
    }
  }, onInvalid);

  if (isEdit && bookingQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const visibleTabs = TABS.filter((entry) => entry.value !== 'dispatch' || isEdit);

  return (
    <Form {...form}>
      <form onSubmit={(event) => event.preventDefault()} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button asChild type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0">
              <Link href="/admin/bookings" aria-label="Back to bookings">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 truncate text-lg font-bold">
                <CalendarCheck className="h-4 w-4 shrink-0 text-muted-foreground" />
                {isEdit && booking ? booking.bookingNumber : 'New booking'}
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                {isEdit && booking ? `${booking.customerName} · ${TRIP_TYPE_LABELS[booking.tripType]}` : 'Advance booking'}
              </p>
            </div>
            {isEdit && booking ? <StatusBadge status={booking.status} /> : null}
          </div>

          <Button type="button" disabled={isSaving} onClick={save}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isEdit ? 'Save changes' : 'Create booking'}
          </Button>
        </div>

        {/* A plain button strip rather than Radix Tabs: the Dispatch panel holds its own
            forms, and nesting those inside a tab panel that unmounts loses in-progress text. */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-card p-1">
          {visibleTabs.map((entry) => (
            <Button
              key={entry.value}
              type="button"
              variant={tab === entry.value ? 'default' : 'ghost'}
              size="sm"
              className="h-8"
              onClick={() => setTab(entry.value)}
            >
              {entry.label}
            </Button>
          ))}
        </div>

        {tab === 'trip' && (
          <Card className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="tripType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trip type</FormLabel>
                    <Select value={field.value ?? TripTypeEnum.OneWay} onValueChange={(value) => field.onChange(value as TripType)}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(Object.keys(TRIP_TYPE_LABELS) as TripType[]).map((value) => (
                          <SelectItem key={value} value={value}>
                            {TRIP_TYPE_LABELS[value]}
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
                name="vehicleTypeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cab class</FormLabel>
                    <Select value={field.value ? String(field.value) : ''} onValueChange={(value) => field.onChange(Number(value))}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={vehicleTypesQuery.isPending ? 'Loading…' : 'Choose a cab class'} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {vehicleTypes.length === 0 ? (
                          <SelectItem value="none" disabled>
                            No cab classes yet — add one under Cab Classes
                          </SelectItem>
                        ) : (
                          vehicleTypes.map((vehicleType) => (
                            <SelectItem key={vehicleType.id} value={String(vehicleType.id)}>
                              {vehicleType.name} · {vehicleType.passengerCapacity} seats
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="pickupAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pickup date &amp; time</FormLabel>
                    <FormControl>
                      <Input type="datetime-local" {...field} value={(field.value as string) ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isRoundTrip && (
                <FormField
                  control={form.control}
                  name="returnAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Return date &amp; time</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} value={(field.value as string) ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {isHourly && (
                <FormField
                  control={form.control}
                  name="durationHours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hours booked</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          placeholder="4"
                          value={field.value ?? ''}
                          onChange={(event) => field.onChange(event.target.value === '' ? null : Number(event.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <PlaceInput
              form={form}
              addressField="pickupAddress"
              latField="pickupLatitude"
              lngField="pickupLongitude"
              label="Pickup address"
              placeholder="Flat, building, street, area"
            />

            <FormField
              control={form.control}
              name="pickupLandmark"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Pickup landmark <span className="font-normal text-muted-foreground">(optional)</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Opposite the metro station" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!isHourly && (
              <>
                <PlaceInput
                  form={form}
                  addressField="dropAddress"
                  latField="dropLatitude"
                  lngField="dropLongitude"
                  label="Drop address"
                  placeholder="Where the trip ends"
                />

                <FormField
                  control={form.control}
                  name="dropLandmark"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Drop landmark <span className="font-normal text-muted-foreground">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            {!isHourly && (
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={measure} disabled={!canMeasure || measuring}>
                  {measuring ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Route className="h-3.5 w-3.5" />}
                  Measure route
                </Button>
                <span className="text-xs text-muted-foreground">
                  {canMeasure ? 'Fills the distance and time from the road route between the two pinned points.' : 'Pick both addresses from the suggestions to measure the route.'}
                </span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="estimatedDistanceKm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estimated distance (km)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step="0.1"
                        placeholder="18.5"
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
                name="estimatedDurationMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estimated time (min)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        placeholder="45"
                        value={field.value ?? ''}
                        onChange={(event) => field.onChange(event.target.value === '' ? null : Number(event.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isAirport && (
                <FormField
                  control={form.control}
                  name="flightNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Flight number</FormLabel>
                      <FormControl>
                        <Input placeholder="6E 2134" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </Card>
        )}

        {tab === 'customer' && (
          <Card className="space-y-5 p-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer name</FormLabel>
                    <FormControl>
                      <Input placeholder="Who is booking" {...field} value={field.value ?? ''} />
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
                    <FormLabel>Contact number</FormLabel>
                    <FormControl>
                      <Input placeholder="9876543210" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="customerEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Email <span className="font-normal text-muted-foreground">(optional)</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="email" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="passengerCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Head count <span className="font-normal text-muted-foreground">(ignored if passenger rows are added)</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        value={field.value ?? ''}
                        onChange={(event) => field.onChange(event.target.value === '' ? 1 : Number(event.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="luggageCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bags</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        value={field.value ?? ''}
                        onChange={(event) => field.onChange(event.target.value === '' ? 0 : Number(event.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <PassengersPanel form={form} />

            <FormField
              control={form.control}
              name="specialInstructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Instructions for the driver <span className="font-normal text-muted-foreground">(the driver sees this)</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea rows={2} placeholder="Call on arrival, child seat needed…" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="internalNotes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Internal notes <span className="font-normal text-muted-foreground">(back office only)</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Card>
        )}

        {tab === 'fare' && (
          <Card className="space-y-5 p-5">
            <FarePanel
              form={form}
              onQuote={quote}
              quoting={quoteMutation.isPending}
              canQuote={!!vehicleTypeId && Number(estimatedDistanceKm) > 0}
            />

            <FormField
              control={form.control}
              name="paymentMode"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <FormLabel>Payment mode</FormLabel>
                  <Select value={field.value ?? PaymentModeEnum.Cash} onValueChange={(value) => field.onChange(value as PaymentMode)}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(Object.keys(PAYMENT_MODE_LABELS) as PaymentMode[]).map((value) => (
                        <SelectItem key={value} value={value}>
                          {PAYMENT_MODE_LABELS[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <p className="text-xs text-muted-foreground">
              The payment status follows the money: it is set from the advance against the total, so a booking can never read
              &ldquo;Paid&rdquo; with a balance outstanding.
            </p>
          </Card>
        )}

        {tab === 'dispatch' && isEdit && booking && (
          <Card className="p-5">
            <DispatchPanel booking={booking} />
          </Card>
        )}
      </form>
    </Form>
  );
}
