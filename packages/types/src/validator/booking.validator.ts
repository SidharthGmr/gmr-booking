import { z } from "zod";
import { BookingSourceEnum, BookingStatusEnum, PaymentModeEnum, PaymentStatusEnum, TripTypeEnum } from "../enum/booking.enum";

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

const nullableText = (max: number, label: string) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, `${label} must be ${max} characters or fewer`).nullable()).optional();

const PHONE_PATTERN = /^(\+?\d{1,3}[\s-]?)?[6-9]\d{9}$/;

/** A fare line: never negative, and inside what Decimal(10,2) can hold. */
const money = (label: string) =>
  z
    .number({ message: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .max(99999999, `${label} is too large`)
    .optional();

const nullableNumber = (label: string, min: number, max: number) =>
  z.preprocess(emptyToNull, z.number({ message: `${label} must be a number` }).min(min, `${label} cannot be negative`).max(max, `${label} is too large`).nullable()).optional();

/** Latitude/longitude as the Mappls picker supplies them. */
const latitude = z.preprocess(emptyToNull, z.number().min(-90, "Latitude is out of range").max(90, "Latitude is out of range").nullable()).optional();
const longitude = z.preprocess(emptyToNull, z.number().min(-180, "Longitude is out of range").max(180, "Longitude is out of range").nullable()).optional();

const requiredDate = (label: string) =>
  z.union([z.string(), z.date()]).refine((value) => !isNaN(new Date(value).getTime()), { message: `${label} is not a valid date and time` });

const nullableDate = (label: string) =>
  z
    .preprocess(emptyToNull, z.union([z.string(), z.date()]).nullable())
    .optional()
    .refine((value) => value == null || !isNaN(new Date(value as string | Date).getTime()), { message: `${label} is not a valid date and time` });

const passengerCount = (label: string, max = 20) =>
  z.number({ message: `${label} must be a number` }).int(`${label} must be a whole number`).min(0, `${label} cannot be negative`).max(max, `${label} must be ${max} or fewer`).optional();

/**
 * One travelling party. A row with nobody in it is meaningless, so at least one adult,
 * child or infant is required - checked here rather than left to produce a booking for
 * zero people.
 */
const bookingPassengerShape = z
  .object({
    fullName: z.string().trim().min(1, "A passenger name is required").max(150, "Name must be 150 characters or fewer"),
    phone: z.preprocess(emptyToNull, z.string().trim().max(20).regex(PHONE_PATTERN, "Enter a valid 10-digit mobile number").nullable()).optional(),
    adultCount: passengerCount("Adults"),
    childCount: passengerCount("Children"),
    infantCount: passengerCount("Infants"),
    seatsRequired: passengerCount("Seats required", 60),
    notes: nullableText(500, "Passenger notes"),
    isPrimary: z.boolean().optional(),
  })
  .superRefine((value, ctx) => {
    const heads = (value.adultCount ?? 1) + (value.childCount ?? 0) + (value.infantCount ?? 0);
    if (heads < 1) {
      ctx.addIssue({ code: "custom", path: ["adultCount"], message: "A passenger row needs at least one person" });
    }
  });

export const bookingPassengerFields = bookingPassengerShape;

const bookingShape = z.object({
  tripType: z.nativeEnum(TripTypeEnum).optional(),
  status: z.nativeEnum(BookingStatusEnum).optional(),
  source: z.nativeEnum(BookingSourceEnum).optional(),

  customerName: z.string().trim().min(1, "A customer name is required").max(150, "Name must be 150 characters or fewer"),
  customerPhone: z
    .string()
    .trim()
    .min(1, "A contact number is required")
    .max(20, "Phone number must be 20 characters or fewer")
    .regex(PHONE_PATTERN, "Enter a valid 10-digit mobile number"),
  customerEmail: z.preprocess(emptyToNull, z.string().trim().email("Enter a valid email address").max(255).nullable()).optional(),
  customerId: nullableText(100, "Customer id"),

  pickupAddress: z.string().trim().min(1, "A pickup address is required").max(500, "Pickup address must be 500 characters or fewer"),
  pickupLandmark: nullableText(255, "Pickup landmark"),
  pickupLatitude: latitude,
  pickupLongitude: longitude,
  dropAddress: nullableText(500, "Drop address"),
  dropLandmark: nullableText(255, "Drop landmark"),
  dropLatitude: latitude,
  dropLongitude: longitude,

  pickupAt: requiredDate("Pickup time"),
  returnAt: nullableDate("Return time"),
  durationHours: z.preprocess(emptyToNull, z.number().int("Hours must be a whole number").min(1, "Book at least one hour").max(720, "That is more than 30 days").nullable()).optional(),
  estimatedDistanceKm: nullableNumber("Estimated distance", 0, 100000),
  estimatedDurationMinutes: z.preprocess(emptyToNull, z.number().int().min(0, "Duration cannot be negative").max(100000).nullable()).optional(),
  actualDistanceKm: nullableNumber("Actual distance", 0, 100000),

  passengerCount: z.number({ message: "Passengers must be a number" }).int("Passengers must be a whole number").min(1, "At least one passenger").max(60, "That is more than a cab holds").optional(),
  passengers: z.array(bookingPassengerShape).max(20, "A booking can carry at most 20 passenger rows").optional(),
  luggageCount: z.number({ message: "Luggage must be a number" }).int("Luggage must be a whole number").min(0, "Luggage cannot be negative").max(60).optional(),
  flightNumber: nullableText(20, "Flight number"),

  vehicleTypeId: z.number({ message: "Choose a cab class" }).int().positive("Choose a cab class"),
  vehicleId: z.preprocess(emptyToNull, z.number().int().positive().nullable()).optional(),
  driverId: z.preprocess(emptyToNull, z.number().int().positive().nullable()).optional(),

  baseFare: money("Base fare"),
  distanceFare: money("Distance fare"),
  waitingCharge: money("Waiting charge"),
  nightSurcharge: money("Night surcharge"),
  tollCharge: money("Toll"),
  parkingCharge: money("Parking"),
  extraCharge: money("Extra charge"),
  discountAmount: money("Discount"),
  taxAmount: money("Tax"),
  totalFare: money("Total fare"),
  advancePaid: money("Advance paid"),

  paymentMode: z.nativeEnum(PaymentModeEnum).optional(),
  paymentStatus: z.nativeEnum(PaymentStatusEnum).optional(),

  specialInstructions: nullableText(2000, "Special instructions"),
  internalNotes: nullableText(2000, "Internal notes"),
});

type BookingShape = z.infer<typeof bookingShape>;

const toDate = (value: unknown): Date | null => {
  if (value == null) return null;
  const date = new Date(value as string | Date);
  return isNaN(date.getTime()) ? null : date;
};

/**
 * Rules that span more than one field.
 *
 * A round trip without a return time, or a return before the pickup, is a data-entry slip
 * rather than a real booking, and it would reach the dispatcher as a trip that can never be
 * completed. The advance paid is checked against the total for the same reason: a deposit
 * larger than the fare is always a typo.
 */
const crossFieldRules = (value: Partial<BookingShape>, ctx: z.RefinementCtx) => {
  const pickup = toDate(value.pickupAt);
  const ret = toDate(value.returnAt);

  if (value.tripType === TripTypeEnum.RoundTrip && value.returnAt == null) {
    ctx.addIssue({ code: "custom", path: ["returnAt"], message: "A round trip needs a return date and time" });
  }

  if (pickup && ret && ret <= pickup) {
    ctx.addIssue({ code: "custom", path: ["returnAt"], message: "The return must be after the pickup" });
  }

  if (value.tripType === TripTypeEnum.Hourly && value.durationHours == null) {
    ctx.addIssue({ code: "custom", path: ["durationHours"], message: "An hourly rental needs a number of hours" });
  }

  // Every trip type but an hourly rental goes somewhere.
  if (value.tripType !== undefined && value.tripType !== TripTypeEnum.Hourly && value.dropAddress !== undefined && !value.dropAddress) {
    ctx.addIssue({ code: "custom", path: ["dropAddress"], message: "A drop address is required for this trip type" });
  }

  if (value.advancePaid != null && value.totalFare != null && value.advancePaid > value.totalFare) {
    ctx.addIssue({ code: "custom", path: ["advancePaid"], message: "The advance cannot be more than the total fare" });
  }

  if (value.discountAmount != null && value.totalFare != null && value.discountAmount > value.totalFare + value.discountAmount) {
    ctx.addIssue({ code: "custom", path: ["discountAmount"], message: "The discount cannot be more than the fare" });
  }
};

/**
 * Flat field schema shared by the admin form and the API, the same split the post and
 * cms-page validators use: forms resolve against this, the API against the body-wrapped
 * exports below.
 *
 * `pickupAt` is *not* required to be in the future here, because the same schema has to
 * load an existing booking into the edit form without the form instantly going invalid.
 * The "no booking in the past" rule belongs to creation only, and lives in `BookingValidator`.
 */
export const bookingFields = bookingShape.superRefine(crossFieldRules);

export const BookingValidator = z.object({
  body: bookingShape.superRefine((value, ctx) => {
    crossFieldRules(value, ctx);

    const pickup = toDate(value.pickupAt);
    // One minute of slack: a form submitted at the top of the minute should not trip on it.
    if (pickup && pickup.getTime() < Date.now() - 60_000) {
      ctx.addIssue({ code: "custom", path: ["pickupAt"], message: "This is an advance booking system - the pickup must be in the future" });
    }
  }),
});

/** PUT is a partial write, and an old booking may legitimately have a past pickup. */
export const UpdateBookingValidator = z.object({
  body: bookingShape.partial().superRefine(crossFieldRules),
});

export const AssignBookingValidator = z.object({
  body: z.object({
    driverId: z.number({ message: "Choose a driver" }).int().positive("Choose a driver"),
    vehicleId: z.number({ message: "Choose a cab" }).int().positive("Choose a cab"),
    note: nullableText(500, "Note"),
  }),
});

export const UpdateBookingStatusValidator = z.object({
  body: z
    .object({
      status: z.nativeEnum(BookingStatusEnum, { message: "Choose a status" }),
      note: nullableText(500, "Note"),
      cancellationReason: nullableText(500, "Cancellation reason"),
    })
    .superRefine((value, ctx) => {
      if (value.status === BookingStatusEnum.Cancelled && !value.cancellationReason?.trim()) {
        ctx.addIssue({ code: "custom", path: ["cancellationReason"], message: "Say why this booking is being cancelled" });
      }
    }),
});

export const FareQuoteValidator = z.object({
  body: z.object({
    vehicleTypeId: z.number({ message: "Choose a cab class" }).int().positive("Choose a cab class"),
    estimatedDistanceKm: z.number({ message: "Distance must be a number" }).min(0, "Distance cannot be negative").max(100000, "That distance is too large"),
    estimatedDurationMinutes: z.preprocess(emptyToNull, z.number().int().min(0).max(100000).nullable()).optional(),
    pickupAt: nullableDate("Pickup time"),
  }),
});

/* ------------------------------------------------------- customer and driver ride flow */

/** A coordinate the customer must actually supply - the fare depends on it. */
const requiredLatitude = z.coerce.number({ message: "Pick the location on the map" }).min(-90, "Latitude is out of range").max(90, "Latitude is out of range");
const requiredLongitude = z.coerce.number({ message: "Pick the location on the map" }).min(-180, "Longitude is out of range").max(180, "Longitude is out of range");

/**
 * Prices every cab class for one pair of coordinates. Nothing is written, so the only
 * rules are that the points are real and are not the same point.
 */
export const FareEstimateValidator = z.object({
  body: z
    .object({
      pickupLatitude: requiredLatitude,
      pickupLongitude: requiredLongitude,
      dropLatitude: requiredLatitude,
      dropLongitude: requiredLongitude,
      pickupAt: nullableDate("Pickup time"),
      vehicleTypeId: z.preprocess(emptyToNull, z.coerce.number().int().positive().nullable()).optional(),
    })
    .superRefine((value, ctx) => {
      if (value.pickupLatitude === value.dropLatitude && value.pickupLongitude === value.dropLongitude) {
        ctx.addIssue({ code: "custom", path: ["dropLatitude"], message: "Pickup and destination are the same place" });
      }
    }),
});

/**
 * What a customer may send when booking.
 *
 * No fare, no status, no driver: every one of those is the server's. `pickupAt` is optional
 * because a ride can be for right now, and is only range-checked when it is sent.
 */
export const RideBookingValidator = z.object({
  body: z
    .object({
      tripType: z.nativeEnum(TripTypeEnum).optional(),

      pickupAddress: z.string().trim().min(1, "Where are we picking you up?").max(500, "Address must be 500 characters or fewer"),
      pickupLandmark: nullableText(255, "Pickup landmark"),
      pickupLatitude: requiredLatitude,
      pickupLongitude: requiredLongitude,
      dropAddress: z.string().trim().min(1, "Where are you going?").max(500, "Address must be 500 characters or fewer"),
      dropLandmark: nullableText(255, "Drop landmark"),
      dropLatitude: requiredLatitude,
      dropLongitude: requiredLongitude,

      pickupAt: nullableDate("Pickup time"),

      vehicleTypeId: z.coerce.number({ message: "Choose a cab class" }).int().positive("Choose a cab class"),
      passengerCount: passengerCount("Passengers"),
      luggageCount: passengerCount("Luggage", 60),
      specialInstructions: nullableText(1000, "Instructions for the driver"),

      customerName: nullableText(150, "Name"),
      customerPhone: z.preprocess(emptyToNull, z.string().trim().max(20).regex(PHONE_PATTERN, "Enter a valid 10-digit mobile number").nullable()).optional(),
    })
    .superRefine((value, ctx) => {
      if (value.pickupLatitude === value.dropLatitude && value.pickupLongitude === value.dropLongitude) {
        ctx.addIssue({ code: "custom", path: ["dropAddress"], message: "Pickup and destination are the same place" });
      }
      // A minute's slack: a "ride now" booking is stamped client-side and may land a
      // moment stale, which is not the same as asking for a cab last Tuesday.
      if (value.pickupAt != null && new Date(value.pickupAt as string | Date).getTime() < Date.now() - 60_000) {
        ctx.addIssue({ code: "custom", path: ["pickupAt"], message: "Choose a pickup time in the future" });
      }
    }),
});

/** A customer calling off their own ride. */
export const CancelBookingValidator = z.object({
  body: z.object({
    cancellationReason: nullableText(500, "Reason"),
  }),
});

/**
 * A driver moving their own ride along.
 *
 * Only the three forward moves are accepted here; which one is legal from where the ride
 * actually is, is settled server-side against `DRIVER_STATUS_TRANSITIONS`.
 */
export const UpdateRideStatusValidator = z.object({
  body: z.object({
    status: z.enum([BookingStatusEnum.Arrived, BookingStatusEnum.OnTrip, BookingStatusEnum.Completed], {
      message: "Choose arrived, started or completed",
    }),
    note: nullableText(500, "Note"),
    actualDistanceKm: nullableNumber("Distance", 0, 100000),
  }),
});
