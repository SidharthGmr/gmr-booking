import { DriverDashboardScreen } from '@/components/taxi/driver/dashboard';

import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Driver List- ${config.appName}`,
};
export default function DriverHomePage() {
  return <DriverDashboardScreen />;
}
