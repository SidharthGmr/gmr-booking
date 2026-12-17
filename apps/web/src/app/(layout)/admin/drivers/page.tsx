import DriverListingWrapper from '@/components/features/drivers/listing-wrapper';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Drivers - ${config.appName}`,
};

export default function AdminDriversPage() {
  return <DriverListingWrapper />;
}
