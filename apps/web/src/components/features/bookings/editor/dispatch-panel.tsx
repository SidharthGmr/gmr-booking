'use client';
import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useAssignBooking, useChangeBookingStatus } from '@/hooks/service-hooks/useBookingService';
import { useGetDriverOptions } from '@/hooks/service-hooks/useDriverService';
import { useGetVehicleOptions } from '@/hooks/service-hooks/useVehicleService';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { BOOKING_STATUS_LABELS, BOOKING_STATUS_TRANSITIONS, BookingDto, BookingStatus, BookingStatusEnum } from '@cms/types';
import { Loader2, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';

interface DispatchPanelProps {
  booking: BookingDto;
}

const formatStamp = (value: Date | string | null) =>
  value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : null;

/**
 * Assignment and lifecycle, kept apart from the booking form on purpose: both are their
 * own endpoints with their own rules, and running them through the form's PUT would let an
 * illegal status move ride along with an unrelated edit.
 */
export default function DispatchPanel({ booking }: DispatchPanelProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const driverOptions = useGetDriverOptions();
  const vehicleOptions = useGetVehicleOptions();
  const assignMutation = useAssignBooking();
  const statusMutation = useChangeBookingStatus();

  const [driverId, setDriverId] = useState<string>(booking.driverId ? String(booking.driverId) : '');
  const [vehicleId, setVehicleId] = useState<string>(booking.vehicleId ? String(booking.vehicleId) : '');
  const [cancelReason, setCancelReason] = useState('');

  // Keep the pickers in step when the booking is refetched after an assign.
  useEffect(() => {
    setDriverId(booking.driverId ? String(booking.driverId) : '');
    setVehicleId(booking.vehicleId ? String(booking.vehicleId) : '');
  }, [booking.driverId, booking.vehicleId]);

  const drivers = driverOptions.data?.data?.data ?? [];
  const vehicles = vehicleOptions.data?.data?.data ?? [];

  // The same transition map the API enforces, so the buttons can never offer a move the
  // server will refuse.
  const nextStatuses: BookingStatus[] = BOOKING_STATUS_TRANSITIONS[booking.status] ?? [];
  const isClosed = nextStatuses.length === 0;

  const assign = async () => {
    if (!driverId || !vehicleId) {
      toast({ variant: 'destructive', title: 'Choose both a driver and a cab' });
      return;
    }

    const response = await assignMutation.mutateAsync({ id: booking.id, model: { driverId: Number(driverId), vehicleId: Number(vehicleId) } });
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Driver and cab assigned' });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not assign', description: <span>{error}</span> });
    }
  };

  const moveTo = async (status: BookingStatus) => {
    if (status === BookingStatusEnum.Cancelled && !cancelReason.trim()) {
      toast({ variant: 'destructive', title: 'Say why this booking is being cancelled' });
      return;
    }

    const response = await statusMutation.mutateAsync({
      id: booking.id,
      model: { status, ...(status === BookingStatusEnum.Cancelled && { cancellationReason: cancelReason.trim() }) },
    });

    if (response && response.status === 200) {
      toast({ variant: 'success', title: `Booking ${BOOKING_STATUS_LABELS[status].toLowerCase()}` });
      setCancelReason('');
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not change the status', description: <span>{error}</span> });
    }
  };

  const stamps = [
    { label: 'Assigned', value: formatStamp(booking.assignedAt) },
    { label: 'Started', value: formatStamp(booking.startedAt) },
    { label: 'Completed', value: formatStamp(booking.completedAt) },
    { label: 'Cancelled', value: formatStamp(booking.cancelledAt) },
  ].filter((stamp) => stamp.value);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">Status</p>
          <StatusBadge status={booking.status} />
        </div>

        {isClosed ? (
          <p className="mt-2 text-xs text-muted-foreground">
            This booking is {BOOKING_STATUS_LABELS[booking.status].toLowerCase()} and final — it cannot move anywhere else.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {nextStatuses.map((status) => (
              <Button
                key={status}
                type="button"
                size="sm"
                variant={status === BookingStatusEnum.Cancelled || status === BookingStatusEnum.NoShow ? 'outline' : 'default'}
                disabled={statusMutation.isPending}
                onClick={() => moveTo(status)}
              >
                {statusMutation.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                Mark {BOOKING_STATUS_LABELS[status].toLowerCase()}
              </Button>
            ))}
          </div>
        )}

        {!isClosed && nextStatuses.includes(BookingStatusEnum.Cancelled) && (
          <div className="mt-3">
            <Label htmlFor="cancel-reason" className="text-xs">
              Cancellation reason <span className="font-normal text-muted-foreground">(required to cancel)</span>
            </Label>
            <Textarea
              id="cancel-reason"
              rows={2}
              className="mt-1.5 resize-none"
              placeholder="Customer called it off, no cab available…"
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
            />
          </div>
        )}
      </div>

      <Separator />

      <div>
        <p className="text-sm font-semibold">Driver &amp; cab</p>
        <p className="text-xs text-muted-foreground">
          A driver or cab already committed to an overlapping trip is refused, as is a suspended driver or an inactive cab.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Driver</Label>
            <Select value={driverId} onValueChange={setDriverId} disabled={isClosed}>
              <SelectTrigger className="mt-1.5 h-9">
                <SelectValue placeholder={driverOptions.isPending ? 'Loading…' : 'Choose a driver'} />
              </SelectTrigger>
              <SelectContent>
                {drivers.length === 0 ? (
                  <SelectItem value="none" disabled>
                    No drivers on the fleet yet
                  </SelectItem>
                ) : (
                  drivers.map((driver) => (
                    <SelectItem key={driver.id} value={String(driver.id)}>
                      {driver.name} · {driver.phone}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Cab</Label>
            <Select value={vehicleId} onValueChange={setVehicleId} disabled={isClosed}>
              <SelectTrigger className="mt-1.5 h-9">
                <SelectValue placeholder={vehicleOptions.isPending ? 'Loading…' : 'Choose a cab'} />
              </SelectTrigger>
              <SelectContent>
                {vehicles.length === 0 ? (
                  <SelectItem value="none" disabled>
                    No active cabs on the fleet yet
                  </SelectItem>
                ) : (
                  vehicles.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={String(vehicle.id)}>
                      {vehicle.registrationNumber}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button type="button" size="sm" className="mt-3 gap-1.5" onClick={assign} disabled={isClosed || assignMutation.isPending}>
          {assignMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5" />}
          {booking.driverId ? 'Reassign' : 'Assign'}
        </Button>
      </div>

      {stamps.length > 0 && (
        <>
          <Separator />
          <div className="grid gap-2 sm:grid-cols-2">
            {stamps.map((stamp) => (
              <div key={stamp.label}>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{stamp.label}</p>
                <p className="text-xs font-medium">{stamp.value}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {booking.statusHistory.length > 0 && (
        <>
          <Separator />
          <div>
            <p className="text-sm font-semibold">History</p>
            <ul className="mt-3 space-y-2.5">
              {booking.statusHistory.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-muted-foreground tabular-nums">
                    {new Date(entry.changedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                  {entry.fromStatus ? (
                    <>
                      <StatusBadge status={entry.fromStatus} size="xs" variant="dot" />
                      <span className="text-muted-foreground">→</span>
                    </>
                  ) : null}
                  <StatusBadge status={entry.toStatus} size="xs" />
                  {entry.note ? <span className="text-muted-foreground">· {entry.note}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
