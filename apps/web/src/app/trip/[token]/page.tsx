import DriverTripScreen from '@/components/taxi/fleet/trip';

/*
 * The fleet driver's trip page, at the URL the office sends on WhatsApp.
 *
 * Public on purpose: fleet drivers hold no login, the unguessable token in the path is
 * the credential and the API decides what it is worth. Nothing here is indexable or
 * worth caching, and the screen itself polls.
 */
export default function TripPage({ params }: { params: { token: string } }) {
  return <DriverTripScreen token={params.token} />;
}
