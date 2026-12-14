import { AdminAlert } from '@prisma/client';
import {
  DriverTripAction,
  IAdminAlert,
  IDriverTrip,
  IFleetBooking,
  IFleetCar,
  IFleetDriver,
  toFleetTime,
} from '@taxi/shared';
import {
  FleetBookingWithRelations,
  FleetCarWithRelations,
  FleetDriverWithRelations,
} from '../database/prisma.includes';
import { toDateOnlyOrNull, toIso, toIsoOrNull, toNumber } from '../utils/serialize';

export const toFleetDriverModel = (driver: FleetDriverWithRelations): IFleetDriver => ({
  id: driver.id,
  name: driver.name,
  phone: driver.phone,
  licenseNumber: driver.licenseNumber,
  licenseExpiry: toDateOnlyOrNull(driver.licenseExpiry),
  isActive: driver.isActive,
  notes: driver.notes,
  agentId: driver.agentId,
  carCount: driver._count.cars,
  createdAt: toIso(driver.createdAt),
  updatedAt: toIso(driver.updatedAt),
});

export const toFleetCarModel = (car: FleetCarWithRelations): IFleetCar => ({
  id: car.id,
  make: car.make,
  model: car.model,
  year: car.year,
  color: car.color,
  plateNumber: car.plateNumber,
  type: car.type,
  seats: car.seats,
  isActive: car.isActive,
  defaultDriverId: car.defaultDriverId,
  defaultDriver: car.defaultDriver,
  agentId: car.agentId,
  createdAt: toIso(car.createdAt),
  updatedAt: toIso(car.updatedAt),
});

const toCarSummary = (booking: FleetBookingWithRelations) => ({
  id: booking.car.id,
  make: booking.car.make,
  model: booking.car.model,
  color: booking.car.color,
  plateNumber: booking.car.plateNumber,
  type: booking.car.type,
});

const timeOrNull = (instant: Date | null) => (instant ? toFleetTime(instant) : null);

export const driverTripPath = (token: string) => `/trip/${token}`;

export const toFleetBookingModel = (booking: FleetBookingWithRelations): IFleetBooking => ({
  id: booking.id,
  bookingNumber: booking.bookingNumber,
  car: toCarSummary(booking),
  driver: booking.driver,
  customerName: booking.customerName,
  customerPhone: booking.customerPhone,
  from: { address: booking.fromAddress, latitude: booking.fromLat, longitude: booking.fromLng },
  to: { address: booking.toAddress, latitude: booking.toLat, longitude: booking.toLng },
  bookingDate: booking.bookingDate.toISOString().slice(0, 10),
  type: booking.type,
  startTime: timeOrNull(booking.startAt),
  endTime: timeOrNull(booking.endAt),
  startAt: toIsoOrNull(booking.startAt),
  endAt: toIsoOrNull(booking.endAt),
  price: toNumber(booking.price),
  notes: booking.notes,
  status: booking.status,
  cancellationReason: booking.cancellationReason,
  tripType: booking.tripType,
  returnTime: timeOrNull(booking.returnAt),
  startedAt: toIsoOrNull(booking.startedAt),
  droppedAt: toIsoOrNull(booking.droppedAt),
  completedAt: toIsoOrNull(booking.completedAt),
  returnState: booking.returnState,
  returnStateAt: toIsoOrNull(booking.returnStateAt),
  returnBookingNumber: booking.returnBooking?.bookingNumber ?? null,
  returnForBookingNumber: booking.returnFor?.bookingNumber ?? null,
  driverLink: driverTripPath(booking.driverToken),
  agentId: booking.agentId,
  createdByName: booking.createdBy?.name ?? null,
  createdAt: toIso(booking.createdAt),
  updatedAt: toIso(booking.updatedAt),
});

export const toDriverTripModel = (
  booking: FleetBookingWithRelations,
  nextActions: DriverTripAction[],
): IDriverTrip => ({
  bookingNumber: booking.bookingNumber,
  status: booking.status,
  tripType: booking.tripType,
  type: booking.type,
  bookingDate: booking.bookingDate.toISOString().slice(0, 10),
  startTime: timeOrNull(booking.startAt),
  endTime: timeOrNull(booking.endAt),
  returnTime: timeOrNull(booking.returnAt),
  car: toCarSummary(booking),
  driverName: booking.driver.name,
  customerName: booking.customerName,
  customerPhone: booking.customerPhone,
  from: { address: booking.fromAddress, latitude: booking.fromLat, longitude: booking.fromLng },
  to: { address: booking.toAddress, latitude: booking.toLat, longitude: booking.toLng },
  startedAt: toIsoOrNull(booking.startedAt),
  droppedAt: toIsoOrNull(booking.droppedAt),
  completedAt: toIsoOrNull(booking.completedAt),
  returnState: booking.returnState,
  nextActions,
});

export const toAdminAlertModel = (alert: AdminAlert): IAdminAlert => ({
  id: alert.id,
  type: alert.type,
  title: alert.title,
  message: alert.message,
  fleetBookingId: alert.fleetBookingId,
  readAt: toIsoOrNull(alert.readAt),
  createdAt: toIso(alert.createdAt),
});
