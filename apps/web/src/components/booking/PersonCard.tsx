import type { IBookingDriver, IContact, IVehicle } from '@taxi/shared';
import { Phone, Star } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { humanize } from '@/lib/utils';

export function DriverCard({ driver, vehicle }: { driver: IBookingDriver; vehicle: IVehicle | null }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Avatar name={driver.name} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink-900">{driver.name}</p>
          <p className="flex items-center gap-1 text-sm text-ink-500">
            <Star className="h-3.5 w-3.5 fill-brand-400 text-brand-400" />
            {driver.averageRating > 0 ? driver.averageRating.toFixed(1) : 'New'} · {driver.totalRides} rides
          </p>
        </div>
        <a
          href={`tel:${driver.phone}`}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          aria-label={`Call ${driver.name}`}
        >
          <Phone className="h-4 w-4" />
        </a>
      </div>
      {vehicle && (
        <div className="flex items-center justify-between rounded-xl bg-ink-50 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-ink-900">
              {vehicle.color} {vehicle.make} {vehicle.model}
            </p>
            <p className="text-xs text-ink-500">
              {humanize(vehicle.type)} · {vehicle.seats} seats
            </p>
          </div>
          <span className="rounded-lg border-2 border-ink-900 bg-white px-2 py-1 font-mono text-sm font-bold tracking-wider text-ink-900">
            {vehicle.plateNumber}
          </span>
        </div>
      )}
    </div>
  );
}

export function CustomerCard({ customer }: { customer: IContact }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={customer.name} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink-900">{customer.name}</p>
        <p className="text-sm text-ink-500">{customer.phone}</p>
      </div>
      <a
        href={`tel:${customer.phone}`}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
        aria-label={`Call ${customer.name}`}
      >
        <Phone className="h-4 w-4" />
      </a>
    </div>
  );
}
