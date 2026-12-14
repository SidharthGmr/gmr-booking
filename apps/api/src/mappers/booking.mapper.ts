import { Location } from '@prisma/client';
import { BookingStatus, IBooking, ILocation } from '@taxi/shared';
import { BookingWithRelations } from '../database/prisma.includes';
import { toIso, toIsoOrNull, toNumber, toNumberOrNull } from '../utils/serialize';
import { toPaymentModel } from './payment.mapper';
import { toReviewModel } from './review.mapper';
import { toContactModel } from './user.mapper';
import { toVehicleModel } from './vehicle.mapper';

export const toLocationModel = (location: Location): ILocation => ({
  id: location.id,
  address: location.address,
  latitude: location.latitude,
  longitude: location.longitude,
});

/**
 * @param revealStartOtp Pass true only when the response goes to the ride's
 * customer — the start code must never reach drivers or admins, or a driver
 * could start a trip without actually picking the rider up.
 */
export const toBookingModel = (booking: BookingWithRelations, revealStartOtp = false): IBooking => ({
  id: booking.id,
  bookingNumber: booking.bookingNumber,
  customerId: booking.customerId,
  driverId: booking.driverId,
  vehicleId: booking.vehicleId,
  status: booking.status,
  pickupLocation: toLocationModel(booking.pickupLocation),
  dropoffLocation: toLocationModel(booking.dropoffLocation),
  distanceKm: toNumber(booking.distanceKm),
  estimatedDurationMin: booking.estimatedDurationMin,
  baseFare: toNumber(booking.baseFare),
  perKmRate: toNumber(booking.perKmRate),
  estimatedFare: toNumber(booking.estimatedFare),
  finalFare: toNumberOrNull(booking.finalFare),
  // Only meaningful while the driver is waiting at pickup.
  startOtp:
    revealStartOtp && booking.status === BookingStatus.ARRIVED ? booking.startOtp : null,
  cancellationReason: booking.cancellationReason,
  cancelledBy: booking.cancelledBy,
  requestedAt: toIso(booking.requestedAt),
  acceptedAt: toIsoOrNull(booking.acceptedAt),
  arrivedAt: toIsoOrNull(booking.arrivedAt),
  startedAt: toIsoOrNull(booking.startedAt),
  completedAt: toIsoOrNull(booking.completedAt),
  cancelledAt: toIsoOrNull(booking.cancelledAt),
  createdAt: toIso(booking.createdAt),
  updatedAt: toIso(booking.updatedAt),
  customer: toContactModel(booking.customer),
  driver: booking.driver
    ? {
        id: booking.driver.id,
        userId: booking.driver.userId,
        name: booking.driver.user.name,
        phone: booking.driver.user.phone,
        averageRating: toNumber(booking.driver.averageRating),
        totalRides: booking.driver.totalRides,
      }
    : null,
  vehicle: booking.vehicle ? toVehicleModel(booking.vehicle) : null,
  payment: booking.payment ? toPaymentModel(booking.payment) : null,
  review: booking.review ? toReviewModel(booking.review) : null,
});
