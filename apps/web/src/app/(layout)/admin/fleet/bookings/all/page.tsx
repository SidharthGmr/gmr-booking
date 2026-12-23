import FleetAllBookings from '@/components/taxi/fleet/all-bookings';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `All fleet bookings - ${config.appName}`,
};

/**
 * The whole register of counter rentals, as against /admin/fleet/bookings, which is the
 * desk for one day. Separate pages because they answer different questions: "who is going
 * out today" needs a wall chart, "what did we take in January" needs search and paging.
 */
export default function AdminFleetAllBookingsPage() {
  return <FleetAllBookings />;
}
