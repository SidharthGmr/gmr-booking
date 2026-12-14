import type {
  CreateFleetBookingDto,
  CreateFleetCarDto,
  CreateFleetDriverDto,
  FleetBookingListParams,
  FleetCarListParams,
  FleetDriverListParams,
  UpdateFleetBookingDto,
  UpdateFleetBookingStatusDto,
  UpdateFleetCarDto,
  UpdateFleetDriverDto,
} from '@taxi/shared';
import { ADMIN_ALERT_POLL_MS, FLEET_BOOKING_STATUS_LABELS, type DriverTripAction } from '@taxi/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from '../query-keys';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

/** Any fleet change can affect cars, drivers, bookings and the schedule — refresh them all. */
const useInvalidateFleet = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: queryKeys.fleet.all });
};

// ── Drivers ─────────────────────────────────────────────────────────────────

export function useFleetDrivers(params: FleetDriverListParams) {
  return useQuery({
    queryKey: queryKeys.fleet.drivers(params),
    queryFn: () => unitOfService().FleetService.listDrivers(params),
    placeholderData: keepPreviousData,
  });
}

export function useCreateFleetDriver() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: (dto: CreateFleetDriverDto) => unitOfService().FleetService.createDriver(dto),
    onSuccess: (d) => {
      invalidate();
      toast.success(`${d.name} added`);
    },
  });
}

export function useUpdateFleetDriver() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateFleetDriverDto }) =>
      unitOfService().FleetService.updateDriver(id, dto),
    onSuccess: () => {
      invalidate();
      toast.success('Driver updated');
    },
  });
}

export function useDeleteFleetDriver() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: (id: string) => unitOfService().FleetService.removeDriver(id),
    onSuccess: () => {
      invalidate();
      toast.success('Driver deleted');
    },
  });
}

// ── Cars ────────────────────────────────────────────────────────────────────

export function useFleetCars(params: FleetCarListParams) {
  return useQuery({
    queryKey: queryKeys.fleet.cars(params),
    queryFn: () => unitOfService().FleetService.listCars(params),
    placeholderData: keepPreviousData,
  });
}

export function useCreateFleetCar() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: (dto: CreateFleetCarDto) => unitOfService().FleetService.createCar(dto),
    onSuccess: (c) => {
      invalidate();
      toast.success(`${c.make} ${c.model} added to your fleet`);
    },
  });
}

export function useUpdateFleetCar() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateFleetCarDto }) =>
      unitOfService().FleetService.updateCar(id, dto),
    onSuccess: () => {
      invalidate();
      toast.success('Car updated');
    },
  });
}

export function useDeleteFleetCar() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: (id: string) => unitOfService().FleetService.removeCar(id),
    onSuccess: () => {
      invalidate();
      toast.success('Car deleted');
    },
  });
}

// ── Bookings ────────────────────────────────────────────────────────────────

export function useFleetBookings(params: FleetBookingListParams) {
  return useQuery({
    queryKey: queryKeys.fleet.bookings(params),
    queryFn: () => unitOfService().FleetService.listBookings(params),
    placeholderData: keepPreviousData,
  });
}

export function useFleetAvailability(date: string | undefined) {
  return useQuery({
    queryKey: queryKeys.fleet.availability(date ?? ''),
    queryFn: () => unitOfService().FleetService.availability(date!),
    enabled: Boolean(date),
    placeholderData: keepPreviousData,
  });
}

export function useCreateFleetBooking() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: (dto: CreateFleetBookingDto) => unitOfService().FleetService.createBooking(dto),
    onSuccess: (b) => {
      invalidate();
      toast.success(`Booking ${b.bookingNumber} confirmed`);
    },
  });
}

export function useUpdateFleetBooking() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateFleetBookingDto }) =>
      unitOfService().FleetService.updateBooking(id, dto),
    onSuccess: () => {
      invalidate();
      toast.success('Booking updated');
    },
  });
}

export function useMarkBackAtBase() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: (id: string) => unitOfService().FleetService.markBackAtBase(id),
    onSuccess: (b) => {
      invalidate();
      toast.success(`${b.car.plateNumber} is back at base`);
    },
  });
}

// ── Admin alerts ────────────────────────────────────────────────────────────

/** Polled feed for the bell; pops a toast whenever new unread alerts arrive. */
export function useAdminAlerts(enabled: boolean) {
  const router = useRouter();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.fleet.alerts,
    queryFn: () => unitOfService().FleetService.alerts({ limit: 15 }),
    enabled,
    refetchInterval: ADMIN_ALERT_POLL_MS,
    refetchIntervalInBackground: true,
  });

  // Toast only for alerts that appear after the first load.
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const items = query.data?.items;
    if (!items) return;
    if (seen.current === null) {
      seen.current = new Set(items.map((a) => a.id));
      return;
    }
    const fresh = items.filter((a) => !a.readAt && !seen.current!.has(a.id));
    fresh.forEach((a) => {
      seen.current!.add(a.id);
      toast.warning(a.title, {
        description: a.message,
        duration: 15_000,
        action: { label: 'View', onClick: () => router.push('/admin/fleet/bookings') },
      });
    });
    // A new alert means a booking changed state too.
    if (fresh.length) qc.invalidateQueries({ queryKey: ['fleet', 'bookings'] });
  }, [query.data, router, qc]);

  return query;
}

export function useMarkAlertRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unitOfService().FleetService.markAlertRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.fleet.alerts }),
  });
}

export function useMarkAllAlertsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => unitOfService().FleetService.markAllAlertsRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.fleet.alerts }),
  });
}

// ── Driver trip page (public) ───────────────────────────────────────────────

export function useDriverTrip(token: string) {
  return useQuery({
    queryKey: ['driver-trip', token],
    queryFn: () => unitOfService().DriverTripService.get(token),
    refetchInterval: 30_000,
  });
}

export function useDriverTripAction(token: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (action: DriverTripAction) => unitOfService().DriverTripService.act(token, action),
    onSuccess: (trip) => qc.setQueryData(['driver-trip', token], trip),
  });
}

export function useUpdateFleetBookingStatus() {
  const invalidate = useInvalidateFleet();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateFleetBookingStatusDto }) =>
      unitOfService().FleetService.updateBookingStatus(id, dto),
    onSuccess: (b) => {
      invalidate();
      toast.success(`${b.bookingNumber}: ${FLEET_BOOKING_STATUS_LABELS[b.status]}`);
    },
  });
}
