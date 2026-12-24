 
import config from '@/config';
import { Metadata } from 'next';
import FleetBookingsScreen from '@/components/taxi/fleet/bookings';

export const metadata: Metadata = {
  title: `Fleet - ${config.appName}`,
};

export default function AdminDriversPage() {
  return <FleetBookingsScreen />;
}


 