import { RideDetailScreen } from '@/components/taxi/customer/ride-detail';

export default function CustomerRideDetailPage({ params }: { params: { id: string } }) {
  return <RideDetailScreen bookingId={params.id} />;
}
