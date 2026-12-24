import FleetBookingPage from '@/components/taxi/fleet/booking-page';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `New Booking - ${config.appName}`,
};

export default function FleetNewBookingPage() {
  return <FleetBookingPage />;
}
