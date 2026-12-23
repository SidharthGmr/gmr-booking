import FleetBookingPage from '@/components/taxi/fleet/booking-page';

export default function AdminEditFleetBookingPage({ params }: { params: { id: string } }) {
  return <FleetBookingPage bookingId={Number(params.id)} />;
}
