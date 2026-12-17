import DriverTripScreen from '@/components/taxi/fleet/trip';

 
export default function TripPage({ params }: { params: { token: string } }) {
  return <DriverTripScreen token={params.token} />;
}
