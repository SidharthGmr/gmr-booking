import FleetBookingPage from '@/components/taxi/fleet/booking-page';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Edit Booking - ${config.appName}`,
};

export default function FleetEditBookingPage({ params }: { params: { id: string } }) {
  return <FleetBookingPage bookingId={Number(params.id)} />;
}
