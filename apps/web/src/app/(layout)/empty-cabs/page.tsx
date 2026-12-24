import EmptyCabsScreen from '@/components/taxi/fleet/empty-cabs';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Empty Cabs - ${config.appName}`,
};

/** The shared board: any signed-in role may look; the middleware only asks for a session. */
export default function EmptyCabsPage() {
  return <EmptyCabsScreen />;
}
