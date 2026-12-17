import { MyRidesScreen } from '@/components/taxi/customer/my-rides';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `My Rides List- ${config.appName}`,
};
export default function MyRidesPage() {
  return <MyRidesScreen />;
}
