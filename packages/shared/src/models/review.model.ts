import { IContact, ISODateString } from './user.model';

export interface IReview {
  id: string;
  bookingId: string;
  customerId: string;
  driverId: string;
  rating: number;
  comment: string | null;
  createdAt: ISODateString;
  customer?: IContact;
  driver?: { id: string; name: string };
  booking?: { id: string; bookingNumber: string; completedAt: ISODateString | null };
}

export interface IRatingSummary {
  averageRating: number;
  totalRatings: number;
  distribution: { rating: number; count: number }[];
}
