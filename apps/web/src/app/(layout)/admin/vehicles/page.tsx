import VehicleListingWrapper from '@/components/features/vehicles/listing-wrapper';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Cabs - ${config.appName}`,
};

export default function AdminVehiclesPage() {
  return <VehicleListingWrapper />;
}
