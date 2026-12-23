import { z } from "zod";
import { FLEET_BOOKING_HORIZON_MONTHS, FLEET_TIME_ZONE, FleetBookingStatusEnum, FleetTripActionEnum, FleetTripTypeEnum } from "../enum/own-fleet.enum";

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

const HH_MM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const YYYY_MM_DD = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Today's date in the fleet's own time zone, as YYYY-MM-DD.
 *
 * Built from `Intl` rather than from the server's local clock: the API may run anywhere,
 * and a booking window that drifts by a day depending on where the container is deployed
 * is worse than no window at all. `en-CA` is used because it formats as YYYY-MM-DD.
 */
export const fleetToday = (now: Date = new Date()): string => new Intl.DateTimeFormat("en-CA", { timeZone: FLEET_TIME_ZONE }).format(now);

/** Tomorrow in the fleet's zone - the second of the counter's two quick-pick days. */
export const fleetTomorrow = (now: Date = new Date()): string => fleetToday(new Date(now.getTime() + 86_400_000));

/**
 * The last date the counter may book, as YYYY-MM-DD.
 *
 * Built from today's fleet-local date rather than by adding milliseconds, so the horizon
 * lands on the same day of the month two months out whatever the months in between are
 * worth. A 31st clamps to the target month's last day instead of rolling into the month
 * after it: day 0 of the following month is that last day, which is what the first Date
 * here works out.
 */
export const fleetLastBookableDate = (now: Date = new Date()): string => {
  const [year, month, day] = fleetToday(now).split("-").map(Number) as [number, number, number];
  const lastDayOfTarget = new Date(Date.UTC(year, month - 1 + FLEET_BOOKING_HORIZON_MONTHS + 1, 0)).getUTCDate();
  const target = new Date(Date.UTC(year, month - 1 + FLEET_BOOKING_HORIZON_MONTHS, Math.min(day, lastDayOfTarget)));
  return target.toISOString().slice(0, 10);
};

/**
 * Whether the counter may book this date: today or later, up to the horizon.
 *
 * A range check, not a list: the window is about sixty days wide now, and building every
 * date in it to run `includes` would be wasted work on every single validation. YYYY-MM-DD
 * sorts the same way as the calendar, so plain string comparison is the whole rule.
 */
export const fleetIsBookableDate = (date: string, now: Date = new Date()): boolean =>
  date >= fleetToday(now) && date <= fleetLastBookableDate(now);

/** Now, as HH:mm in the fleet's time zone - for "the start must still be in the future". */
export const fleetNowTime = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat("en-GB", { timeZone: FLEET_TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);

const minutesOf = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

/* --------------------------------------------------------------------- cars */

const fleetCarShape = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(4, "Enter the registration number")
    .max(20, "Registration number must be 20 characters or fewer")
    .regex(/^[A-Za-z0-9\s-]+$/, "Registration number may only contain letters, numbers, spaces and hyphens"),
  make: z.preprocess(emptyToNull, z.string().trim().max(60).nullable()).optional(),
  model: z.preprocess(emptyToNull, z.string().trim().max(60).nullable()).optional(),
  manufactureYear: z.preprocess(emptyToNull, z.coerce.number().int().min(1950).max(new Date().getFullYear() + 1).nullable()).optional(),
  color: z.preprocess(emptyToNull, z.string().trim().max(40).nullable()).optional(),
  seatingCapacity: z.coerce.number().int().min(1, "A car seats at least one").max(60, "That is too many seats").optional(),
  vehicleTypeId: z.preprocess(emptyToNull, z.coerce.number().int().positive().nullable()).optional(),
  defaultDriverId: z.preprocess(emptyToNull, z.coerce.number().int().positive().nullable()).optional(),
  isActive: z.coerce.boolean().optional(),
  notes: z.preprocess(emptyToNull, z.string().trim().max(1000).nullable()).optional(),
});

/** The whole-form schema for the browser's resolver - same shape the API validates. */
export const FleetCarFields = fleetCarShape;

export const CreateFleetCarValidator = z.object({ body: fleetCarShape });
export const UpdateFleetCarValidator = z.object({ body: fleetCarShape.partial() });

/* ------------------------------------------------------------------ drivers */

const fleetDriverShape = z.object({
  name: z.string().trim().min(2, "Enter the driver's name").max(100, "Name must be 100 characters or fewer"),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a phone number")
    .max(20, "Phone number must be 20 characters or fewer")
    .regex(/^[0-9+\-\s()]+$/, "Phone number may only contain digits and + - ( )"),
  licenseNumber: z.string().trim().min(4, "Enter the licence number").max(40, "Licence number must be 40 characters or fewer"),
  licenseExpiry: z
    .preprocess(emptyToNull, z.union([z.string(), z.date()]).nullable())
    .optional()
    .refine((value) => value == null || !isNaN(new Date(value as string | Date).getTime()), { message: "Licence expiry is not a valid date" }),
  isActive: z.coerce.boolean().optional(),
  notes: z.preprocess(emptyToNull, z.string().trim().max(1000).nullable()).optional(),
});

/** The whole-form schema for the browser's resolver - same shape the API validates. */
export const FleetDriverFields = fleetDriverShape;

export const CreateFleetDriverValidator = z.object({ body: fleetDriverShape });
export const UpdateFleetDriverValidator = z.object({ body: fleetDriverShape.partial() });

/* ----------------------------------------------------------------- bookings */

const fleetBookingShape = z.object({
  carId: z.coerce.number().int().positive("Choose a car"),
  driverId: z.preprocess(emptyToNull, z.coerce.number().int().positive().nullable()).optional(),
  customerName: z.string().trim().min(2, "Enter the customer's name").max(100, "Name must be 100 characters or fewer"),
  customerPhone: z
    .string()
    .trim()
    .min(7, "Enter the customer's phone number")
    .max(20, "Phone number must be 20 characters or fewer")
    .regex(/^[0-9+\-\s()]+$/, "Phone number may only contain digits and + - ( )"),
  fromAddress: z.string().trim().min(3, "Enter where the trip starts").max(500, "Address must be 500 characters or fewer"),
  fromLatitude: z.preprocess(emptyToNull, z.coerce.number().min(-90).max(90).nullable()).optional(),
  fromLongitude: z.preprocess(emptyToNull, z.coerce.number().min(-180).max(180).nullable()).optional(),
  toAddress: z.string().trim().min(3, "Enter where the trip ends").max(500, "Address must be 500 characters or fewer"),
  toLatitude: z.preprocess(emptyToNull, z.coerce.number().min(-90).max(90).nullable()).optional(),
  toLongitude: z.preprocess(emptyToNull, z.coerce.number().min(-180).max(180).nullable()).optional(),
  tripType: z.nativeEnum(FleetTripTypeEnum).optional(),
  bookingDate: z.string().regex(YYYY_MM_DD, "Pick a date"),
  isFullDay: z.coerce.boolean().optional(),
  startTime: z.preprocess(emptyToNull, z.string().regex(HH_MM, "Start time must be HH:mm").nullable()).optional(),
  endTime: z.preprocess(emptyToNull, z.string().regex(HH_MM, "End time must be HH:mm").nullable()).optional(),
  returnTime: z.preprocess(emptyToNull, z.string().regex(HH_MM, "Return time must be HH:mm").nullable()).optional(),
  price: z.coerce.number({ message: "Enter the price" }).positive("The price must be more than zero").max(99999999, "That price is too large"),
  advanceAmount: z.preprocess(emptyToNull, z.coerce.number().min(0, "An advance cannot be negative").max(99999999, "That advance is too large").nullable()).optional(),
  returnForBookingId: z.preprocess(emptyToNull, z.coerce.number().int().positive().nullable()).optional(),
});

/**
 * The rules that make a rental bookable, applied to whole-form values rather than to one
 * field at a time because every one of them is about how two fields relate.
 *
 * These run on the API as well as in the browser - the same file, so the two cannot drift.
 * The one thing they cannot check is whether the car is free: that needs the database and
 * a lock, and is re-checked at the moment of writing.
 */
const bookingRules = <T extends z.ZodTypeAny>(schema: T) =>
  schema.superRefine((raw: unknown, ctx: z.RefinementCtx) => {
      const value = (raw ?? {}) as Record<string, unknown>;
      const bookingDate = value['bookingDate'] as string | undefined;
      const isFullDay = value['isFullDay'] as boolean | undefined;
      const startTime = value['startTime'] as string | null | undefined;
      const endTime = value['endTime'] as string | null | undefined;
      const returnTime = value['returnTime'] as string | null | undefined;
      const tripType = value['tripType'] as string | undefined;
      const price = value['price'];
      const advanceAmount = value['advanceAmount'];

      // Taking more up front than the trip costs is always a typo, and it would make the
      // balance negative on every screen that shows one.
      if (price != null && advanceAmount != null && Number(advanceAmount) > Number(price)) {
        ctx.addIssue({ code: 'custom', path: ['advanceAmount'], message: 'The advance cannot be more than the price' });
      }

      if (bookingDate !== undefined) {
        if (!fleetIsBookableDate(bookingDate)) {
          ctx.addIssue({
            code: 'custom',
            path: ['bookingDate'],
            message: `Bookings run from today up to ${fleetLastBookableDate()} - a past date cannot be booked`,
          });
        }
      }

      const isToday = bookingDate === fleetToday();

      /*
       * Whether this body moves the booking in time at all.
       *
       * An edit that changes only the price or the customer's name touches none of these,
       * and must not be told to "enter a start time": the times it is not sending are
       * already on the booking. Only a body that moves the rental is held to the slot
       * rules, and `bookingDate` present means the whole window is being restated.
       */
      const touchesSchedule = bookingDate !== undefined || isFullDay !== undefined || startTime !== undefined || endTime !== undefined;
      const restatesWindow = bookingDate !== undefined;

      if (touchesSchedule && isFullDay !== true) {
        if (restatesWindow) {
          if (!startTime) ctx.addIssue({ code: 'custom', path: ['startTime'], message: 'Enter a start time, or book the full day' });
          if (!endTime) ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'Enter an end time, or book the full day' });
        }

        if (startTime && endTime && minutesOf(endTime) <= minutesOf(startTime)) {
          ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'The end time must be after the start time' });
        }
        // Only for today: a 09:00 slot tomorrow is perfectly fine at 14:00 today.
        if (isToday && startTime && minutesOf(startTime) <= minutesOf(fleetNowTime())) {
          ctx.addIssue({ code: 'custom', path: ['startTime'], message: 'The start time has already passed' });
        }
      }

      if (tripType === FleetTripTypeEnum.RoundTrip) {
        if (!returnTime) {
          ctx.addIssue({ code: 'custom', path: ['returnTime'], message: 'A round trip needs a return time' });
        } else {
          if (isFullDay !== true && startTime && endTime) {
            const minutes = minutesOf(returnTime);
            if (minutes < minutesOf(startTime) || minutes > minutesOf(endTime)) {
              ctx.addIssue({ code: 'custom', path: ['returnTime'], message: 'The return time must fall inside the booked slot' });
            }
          }
          if (isToday && minutesOf(returnTime) <= minutesOf(fleetNowTime())) {
            ctx.addIssue({ code: 'custom', path: ['returnTime'], message: 'The return time has already passed' });
          }
        }
      }
    });

/**
 * The whole-form schema, for the browser's react-hook-form resolver. The same shape and
 * cross-field rules the API runs - exported at body level because the client validates the
 * form values themselves, not a `{ body }` envelope.
 */
export const FleetBookingFields = bookingRules(fleetBookingShape);

export const CreateFleetBookingValidator = z.object({ body: FleetBookingFields });

/**
 * Editing re-runs the same rules, because changing the date, the times or the trip type
 * can break them - and a partial body that omits them leaves the rules satisfied by
 * default, which is what we want: changing only the price re-checks nothing.
 */
export const UpdateFleetBookingValidator = z.object({ body: bookingRules(fleetBookingShape.partial()) });

export const UpdateFleetBookingStatusValidator = z.object({
  body: z.object({
    status: z.nativeEnum(FleetBookingStatusEnum),
    cancellationReason: z.preprocess(emptyToNull, z.string().trim().max(500).nullable()).optional(),
  }),
});

export const FleetTripActionValidator = z.object({
  body: z.object({ action: z.nativeEnum(FleetTripActionEnum) }),
});
