import FleetBookingsScreen from '@/components/taxi/fleet/bookings';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Fleet Bookings - ${config.appName}`,
};

export default function FleetBookingsPage() {
  return <FleetBookingsScreen />;
}
