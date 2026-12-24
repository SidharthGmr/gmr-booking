import FleetBookingsScreen from '@/components/taxi/fleet/bookings';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Fleet - ${config.appName}`,
};

/**
 * The fleet owner's portal home - the same day desk the office sees at /admin/fleet,
 * at an address of the fleet owner's own, the way drivers get /driver.
 */
export default function FleetHomePage() {
  return <FleetBookingsScreen />;
}
