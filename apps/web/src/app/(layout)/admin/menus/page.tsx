import MenusListingWrapper from '@/components/features/menus/listing-wrapper';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Menus - ${config.appName}`,
};

export default function AdminMenusPage() {
  return <MenusListingWrapper />;
}
