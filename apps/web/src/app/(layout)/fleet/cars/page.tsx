import FleetCarsScreen from '@/components/taxi/fleet/cars';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Fleet Cars - ${config.appName}`,
};

export default function FleetCarsPage() {
  return <FleetCarsScreen />;
}
