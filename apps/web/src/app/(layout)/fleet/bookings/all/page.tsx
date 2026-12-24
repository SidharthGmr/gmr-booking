import FleetAllBookings from '@/components/taxi/fleet/all-bookings';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `All Bookings - ${config.appName}`,
};

export default function FleetAllBookingsPage() {
  return <FleetAllBookings />;
}
