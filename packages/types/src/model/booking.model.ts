import { BookingSource, BookingStatus, PaymentMode, PaymentStatus, TripType } from "../enum/booking.enum";

/** One travelling party on a booking. */
export interface BookingPassengerModel {
  fullName: string;
  phone?: string | null;
  adultCount?: number;
  childCount?: number;
  infantCount?: number;
  seatsRequired?: number;
  notes?: string | null;
  isPrimary?: boolean;
}

/**
 * What the admin booking form sends.
 *
 * `bookingNumber`, `balanceDue` and every lifecycle stamp are deliberately absent: the
 * server owns them. A client that sent a total would otherwise be trusted for it.
 */
export interface CreateBookingModel {
  tripType?: TripType;
  status?: BookingStatus;
  source?: BookingSource;

  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  /** Links the booking to a registered account; omitted for a phone or walk-in booking. */
  customerId?: string | null;

  pickupAddress: string;
  pickupLandmark?: string | null;
  pickupLatitude?: number | null;
  pickupLongitude?: number | null;
  dropAddress?: string | null;
  dropLandmark?: string | null;
  dropLatitude?: number | null;
  dropLongitude?: number | null;

  /** When the cab is due. Must be in the future on create. */
  pickupAt: Date | string;
  /** Required for a round trip; must be after `pickupAt`. */
  returnAt?: Date | string | null;
  durationHours?: number | null;
  estimatedDistanceKm?: number | null;
  estimatedDurationMinutes?: number | null;
  actualDistanceKm?: number | null;

  /** Ignored when `passengers` is supplied: the total is then derived from those rows. */
  passengerCount?: number;
  /**
   * The travelling party, broken down by age band. Sending this replaces the whole set,
   * the same way `categoryIds` works on a post.
   */
  passengers?: BookingPassengerModel[];
  luggageCount?: number;
  flightNumber?: string | null;

  vehicleTypeId: number;
  vehicleId?: number | null;
  driverId?: number | null;

  /** Any fare line left out is quoted from the cab class's price card. */
  baseFare?: number;
  distanceFare?: number;
  waitingCharge?: number;
  nightSurcharge?: number;
  tollCharge?: number;
  parkingCharge?: number;
  extraCharge?: number;
  discountAmount?: number;
  taxAmount?: number;
  totalFare?: number;
  advancePaid?: number;

  paymentMode?: PaymentMode;
  paymentStatus?: PaymentStatus;

  specialInstructions?: string | null;
  internalNotes?: string | null;
}

export type UpdateBookingModel = Partial<CreateBookingModel>;

/** Hands a booking to a driver and a cab in one move. */
export interface AssignBookingModel {
  driverId: number;
  vehicleId: number;
  note?: string | null;
}

/** Walks a booking along its lifecycle; the move is validated server-side. */
export interface UpdateBookingStatusModel {
  status: BookingStatus;
  note?: string | null;
  /** Required when moving to CANCELLED. */
  cancellationReason?: string | null;
}

/**
 * What a customer's booking form sends.
 *
 * Far narrower than `CreateBookingModel`: no status, no driver, no fare lines, no internal
 * notes. The customer says where and when and in what; the server decides the rest, which
 * is what stops a rider naming their own price.
 */
export interface CreateRideBookingModel {
  tripType?: TripType;

  pickupAddress: string;
  pickupLandmark?: string | null;
  pickupLatitude: number;
  pickupLongitude: number;
  dropAddress: string;
  dropLandmark?: string | null;
  dropLatitude: number;
  dropLongitude: number;

  /** Omit to ride now; send a future time to book ahead. */
  pickupAt?: Date | string | null;

  vehicleTypeId: number;
  passengerCount?: number;
  luggageCount?: number;
  specialInstructions?: string | null;

  /** Only used when the signed-in account books on someone else's behalf. */
  customerName?: string | null;
  customerPhone?: string | null;
}

/** A customer calling off their own ride. */
export interface CancelBookingModel {
  cancellationReason?: string | null;
}

/** A driver moving their own ride along: ARRIVED, ON_TRIP or COMPLETED. */
export interface UpdateRideStatusModel {
  status: BookingStatus;
  note?: string | null;
  /** Recorded on completion when the driver read the odometer. */
  actualDistanceKm?: number | null;
}

/**
 * Asks the server to price every cab class for a pair of coordinates.
 *
 * Nothing is saved, and the numbers that come back are re-derived when the booking is
 * created - a quote is a quote, never an input the server trusts.
 */
export interface FareEstimateModel {
  pickupLatitude: number;
  pickupLongitude: number;
  dropLatitude: number;
  dropLongitude: number;
  /** Decides whether the night surcharge applies. Defaults to now. */
  pickupAt?: Date | string | null;
  /** Limits the quote to one cab class; omitted, every published class is priced. */
  vehicleTypeId?: number | null;
}

/** Asks the server what a trip would cost, before anything is saved. */
export interface FareQuoteModel {
  vehicleTypeId: number;
  estimatedDistanceKm: number;
  estimatedDurationMinutes?: number | null;
  /** Decides whether the night surcharge applies. Defaults to now. */
  pickupAt?: Date | string | null;
}
