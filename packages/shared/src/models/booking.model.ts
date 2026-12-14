import { BookingStatus, UserRole } from '../enums';
import { ILocation } from './location.model';
import { IPayment } from './payment.model';
import { IReview } from './review.model';
import { IContact, ISODateString } from './user.model';
import { IVehicle } from './vehicle.model';

export interface IBookingDriver {
  id: string;
  userId: string;
  name: string;
  phone: string;
  averageRating: number;
  totalRides: number;
}

export interface IBooking {
  id: string;
  bookingNumber: string;
  customerId: string;
  driverId: string | null;
  vehicleId: string | null;
  status: BookingStatus;

  pickupLocation: ILocation;
  dropoffLocation: ILocation;

  /** Fare snapshot captured at booking time so later fare changes never alter old rides. */
  distanceKm: number;
  estimatedDurationMin: number;
  baseFare: number;
  perKmRate: number;
  estimatedFare: number;
  finalFare: number | null;

  /**
   * 4-digit code the rider shares with the driver to start the trip.
   * The API reveals it only to the ride's customer, and only while the
   * ride is ARRIVED — it is always null for drivers and admins.
   */
  startOtp: string | null;

  cancellationReason: string | null;
  cancelledBy: UserRole | null;

  requestedAt: ISODateString;
  acceptedAt: ISODateString | null;
  arrivedAt: ISODateString | null;
  startedAt: ISODateString | null;
  completedAt: ISODateString | null;
  cancelledAt: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;

  customer: IContact;
  driver: IBookingDriver | null;
  vehicle: IVehicle | null;
  payment: IPayment | null;
  review: IReview | null;
}
