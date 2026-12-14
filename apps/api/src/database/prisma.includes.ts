import { Prisma } from '@prisma/client';

/** Never select password hashes outside the auth flow. */
export const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export const contactUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
} satisfies Prisma.UserSelect;

export const driverInclude = {
  user: { select: safeUserSelect },
  availability: true,
  vehicles: { orderBy: { createdAt: 'desc' as const } },
} satisfies Prisma.DriverInclude;

export const bookingInclude = {
  pickupLocation: true,
  dropoffLocation: true,
  customer: { select: contactUserSelect },
  driver: { include: { user: { select: contactUserSelect } } },
  vehicle: true,
  payment: true,
  review: true,
} satisfies Prisma.BookingInclude;

export const paymentInclude = {
  booking: {
    include: {
      pickupLocation: true,
      dropoffLocation: true,
      customer: { select: contactUserSelect },
      driver: { include: { user: { select: contactUserSelect } } },
    },
  },
} satisfies Prisma.PaymentInclude;

export const reviewInclude = {
  customer: { select: contactUserSelect },
  driver: { include: { user: { select: contactUserSelect } } },
  booking: { select: { id: true, bookingNumber: true, completedAt: true } },
} satisfies Prisma.ReviewInclude;

export type SafeUser = Prisma.UserGetPayload<{ select: typeof safeUserSelect }>;
export type DriverWithRelations = Prisma.DriverGetPayload<{ include: typeof driverInclude }>;
export type BookingWithRelations = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;
export type PaymentWithRelations = Prisma.PaymentGetPayload<{ include: typeof paymentInclude }>;
export type ReviewWithRelations = Prisma.ReviewGetPayload<{ include: typeof reviewInclude }>;

// ── Own fleet ───────────────────────────────────────────────────────────────

export const fleetDriverSummarySelect = {
  id: true,
  name: true,
  phone: true,
} satisfies Prisma.FleetDriverSelect;

export const fleetDriverInclude = {
  _count: { select: { cars: true } },
} satisfies Prisma.FleetDriverInclude;

export const fleetCarInclude = {
  defaultDriver: { select: fleetDriverSummarySelect },
} satisfies Prisma.FleetCarInclude;

export const fleetBookingInclude = {
  car: true,
  driver: { select: fleetDriverSummarySelect },
  createdBy: { select: { name: true } },
  returnBooking: { select: { bookingNumber: true } },
  returnFor: { select: { id: true, bookingNumber: true } },
} satisfies Prisma.FleetBookingInclude;

export type FleetDriverWithRelations = Prisma.FleetDriverGetPayload<{
  include: typeof fleetDriverInclude;
}>;
export type FleetCarWithRelations = Prisma.FleetCarGetPayload<{ include: typeof fleetCarInclude }>;
export type FleetBookingWithRelations = Prisma.FleetBookingGetPayload<{
  include: typeof fleetBookingInclude;
}>;
