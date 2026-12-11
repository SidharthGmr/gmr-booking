import { BookingSource, BookingStatus, PaymentMode, PaymentStatus, TripType } from "../enum/booking.enum";
import { FareRuleSourceDto } from "./fare-rule.dto";
import { PaymentDto } from "./payment.dto";
import { ReviewDto } from "./review.dto";
import { DriverSummaryDto, VehicleTypeSummaryDto } from "./vehicle.dto";

/** The cab as nested inside a booking payload. */
export interface VehicleSummaryDto {
  id: number;
  registrationNumber: string;
  make: string | null;
  model: string | null;
}

/**
 * A party travelling on the booking, broken down by age band.
 *
 * `seatsRequired` is separate from the head count on purpose: an infant on a lap needs no
 * seat, and a child seat can need two.
 */
export interface BookingPassengerDto {
  id: number;
  fullName: string;
  phone: string | null;
  adultCount: number;
  childCount: number;
  infantCount: number;
  seatsRequired: number;
  notes: string | null;
  /** The person the driver asks for at the pickup point. */
  isPrimary: boolean;
}

/** One entry of the booking's audit trail. */
export interface BookingStatusHistoryDto {
  id: number;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  note: string | null;
  changedById: string | null;
  changedAt: Date | string;
}

/**
 * The fare, broken out line by line.
 *
 * Every figure is a `number` here: the columns are Prisma `Decimal(10,2)` and the
 * repository converts them on the way out, so a screen never has to deal with a Decimal
 * object or a string that looks like one.
 */
export interface BookingFareDto {
  baseFare: number;
  distanceFare: number;
  waitingCharge: number;
  /**
   * The rates this booking was priced at, as they stood when it was quoted.
   *
   * Kept alongside the amounts so a past fare can be explained and re-derived, not merely
   * preserved. `fareRuleId` names the rule that supplied them, or null when the cab class's
   * own price card did.
   */
  perKmRate: number;
  minimumFare: number;
  fareRuleId: number | null;
  nightSurcharge: number;
  tollCharge: number;
  parkingCharge: number;
  extraCharge: number;
  discountAmount: number;
  taxAmount: number;
  totalFare: number;
  advancePaid: number;
  balanceDue: number;
}

/** The full admin-facing booking record. */
export interface BookingDto extends BookingFareDto {
  id: number;
  bookingNumber: string;
  tripType: TripType;
  status: BookingStatus;
  source: BookingSource;

  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  customerId: string | null;

  pickupAddress: string;
  pickupLandmark: string | null;
  pickupLatitude: number | null;
  pickupLongitude: number | null;
  dropAddress: string | null;
  dropLandmark: string | null;
  dropLatitude: number | null;
  dropLongitude: number | null;

  pickupAt: Date | string;
  returnAt: Date | string | null;
  durationHours: number | null;
  estimatedDistanceKm: number | null;
  estimatedDurationMinutes: number | null;
  actualDistanceKm: number | null;

  passengerCount: number;
  luggageCount: number;
  flightNumber: string | null;

  vehicleTypeId: number;
  vehicleType: VehicleTypeSummaryDto | null;
  vehicleId: number | null;
  vehicle: VehicleSummaryDto | null;
  driverId: number | null;
  driver: DriverSummaryDto | null;

  paymentMode: PaymentMode;
  paymentStatus: PaymentStatus;

  specialInstructions: string | null;
  internalNotes: string | null;

  assignedAt: Date | string | null;
  acceptedAt: Date | string | null;
  arrivedAt: Date | string | null;
  startedAt: Date | string | null;
  completedAt: Date | string | null;
  cancelledAt: Date | string | null;
  cancellationReason: string | null;

  passengers: BookingPassengerDto[];
  statusHistory: BookingStatusHistoryDto[];
  /** The ledger row. Null only for bookings raised before payments were tracked. */
  payment: PaymentDto | null;
  /** The customer's rating, once they have left one. */
  review: ReviewDto | null;

  createdById: string | null;
  updatedById: string | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** The slimmer row the bookings table renders: no fare breakdown, no notes, no history. */
export interface BookingListItemDto {
  id: number;
  bookingNumber: string;
  tripType: TripType;
  status: BookingStatus;
  source: BookingSource;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  dropAddress: string | null;
  pickupAt: Date | string;
  returnAt: Date | string | null;
  passengerCount: number;
  vehicleType: VehicleTypeSummaryDto | null;
  vehicle: VehicleSummaryDto | null;
  driver: DriverSummaryDto | null;
  totalFare: number;
  advancePaid: number;
  balanceDue: number;
  paymentStatus: PaymentStatus;
  /** True once the customer has rated this ride, so the UI can hide the prompt. */
  hasReview: boolean;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/**
 * A ride request as a driver sees it before taking it.
 *
 * The customer's phone number is absent on purpose: a driver gets it when the ride is
 * theirs, not while they are deciding.
 */
export interface RideRequestDto {
  id: number;
  bookingNumber: string;
  tripType: TripType;
  customerName: string;
  pickupAddress: string;
  pickupLandmark: string | null;
  dropAddress: string | null;
  pickupAt: Date | string;
  estimatedDistanceKm: number | null;
  estimatedDurationMinutes: number | null;
  passengerCount: number;
  luggageCount: number;
  totalFare: number;
  vehicleType: VehicleTypeSummaryDto | null;
  specialInstructions: string | null;
  createdAt: Date | string;
}

/** The counts the bookings dashboard strip shows above the table. */
export interface BookingSummaryDto {
  total: number;
  pending: number;
  confirmed: number;
  assigned: number;
  onTrip: number;
  completed: number;
  cancelled: number;
  /** Bookings whose pickup falls on today's date. */
  today: number;
  /** Bookings with a pickup still ahead of now. */
  upcoming: number;
  /** Sum of `balanceDue` across every booking that is not cancelled. */
  outstandingAmount: number;
}

/**
 * A server-side fare quote for the chosen cab class and distance, shown in the booking
 * form before anything is saved. The admin may still override any line.
 */
export interface FareQuoteDto {
  vehicleTypeId: number;
  estimatedDistanceKm: number;
  estimatedDurationMinutes: number | null;
  baseFare: number;
  distanceFare: number;
  nightSurcharge: number;
  taxAmount: number;
  totalFare: number;
  /** True when the minimum fare floor was applied instead of the computed total. */
  minimumFareApplied: boolean;
  /** Which price card produced these numbers. */
  appliedRule?: FareRuleSourceDto;
}

/**
 * What the customer's "estimate my fare" button gets back.
 *
 * One quote per cab class, so the rider picks a car knowing the price, and the distance is
 * returned once because it does not depend on the car.
 */
export interface FareEstimateDto {
  /**
   * Straight-line distance between the two points, by the Haversine formula - not road
   * distance. Labelled an estimate everywhere it is shown for exactly that reason.
   */
  estimatedDistanceKm: number;
  estimatedDurationMinutes: number;
  /** How the distance was worked out, so a later road-distance provider can say so here. */
  distanceSource: 'HAVERSINE' | 'ROUTE_PROVIDER';
  pickupAt: Date | string;
  options: FareEstimateOptionDto[];
}

/** One cab class, priced. */
export interface FareEstimateOptionDto extends FareQuoteDto {
  vehicleTypeName: string;
  vehicleTypeSlug: string;
  imageUrl: string | null;
  passengerCapacity: number;
  luggageCapacity: number;
  /** False when no cab of this class is on the road right now; the option is shown greyed. */
  isAvailable: boolean;
}
