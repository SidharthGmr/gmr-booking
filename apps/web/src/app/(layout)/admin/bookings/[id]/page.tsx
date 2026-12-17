import BookingEditor from '@/components/features/bookings/editor';
import config from '@/config';
import { Metadata } from 'next';

interface AdminBookingEditorPageProps {
  params: {
    id: string;
  };
}

export function generateMetadata({ params }: AdminBookingEditorPageProps): Metadata {
  const id = Number(params.id);
  return {
    title: `${id > 0 ? 'Edit Booking' : 'New Booking'} - ${config.appName}`,
  };
}

export default function AdminBookingEditorPage({ params }: AdminBookingEditorPageProps) {
  // The route is shared: /admin/bookings/0 renders the create form, /admin/bookings/12 edits booking 12.
  const id = Number(params.id);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <BookingEditor id={Number.isFinite(id) ? id : 0} />
    </div>
  );
}
