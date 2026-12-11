import VehicleTypeListingWrapper from '@/components/features/vehicle-types/listing-wrapper';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Cab Classes - ${config.appName}`,
};

export default function AdminVehicleTypesPage() {
  return <VehicleTypeListingWrapper />;
}
