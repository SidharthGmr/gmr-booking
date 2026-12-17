import BookingListingWrapper from '@/components/features/bookings/listing-wrapper';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Bookings - ${config.appName}`,
};

export default function AdminBookingsPage() {
  return <BookingListingWrapper />;
}
