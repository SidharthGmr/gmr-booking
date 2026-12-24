import FleetDriversScreen from '@/components/taxi/fleet/drivers';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Fleet Drivers - ${config.appName}`,
};

export default function FleetDriversPage() {
  return <FleetDriversScreen />;
}
