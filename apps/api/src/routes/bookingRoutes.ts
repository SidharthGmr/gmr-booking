import {
  AssignBookingValidator,
  BookingValidator,
  FareQuoteValidator,
  UpdateBookingStatusValidator,
  UpdateBookingValidator,
} from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { BookingController } from "../controllers/booking.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const bookingRouter = Router();
const bookingController = container.get<BookingController>(TYPES.BookingController);

// Bookings are admin-only for now. EDITOR is a content role - it writes the blog, not trips.
const BOOKING_ADMIN_ROLES = [Role.SUPER_ADMIN, Role.ADMIN];

/**
 * @swagger
 * tags:
 *   - name: Booking
 *     description: Advance taxi bookings
 */

/**
 * @swagger
 * /bookings/summary:
 *   get:
 *     summary: Counts for the bookings dashboard
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Booking summary fetched successfully
 */
// Before `/:id`, or "summary" is parsed as an id.
bookingRouter.get("/summary", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(bookingController.getSummary));

/**
 * @swagger
 * /bookings/quote:
 *   post:
 *     summary: Quote a fare
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     description: Prices a trip from the cab class's card without saving anything. The base fare covers the first baseKm; a night pickup adds its percentage; the class minimum is a floor.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - vehicleTypeId
 *               - estimatedDistanceKm
 *             properties:
 *               vehicleTypeId:
 *                 type: integer
 *               estimatedDistanceKm:
 *                 type: number
 *               estimatedDurationMinutes:
 *                 type: integer
 *               pickupAt:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Fare quoted successfully
 */
bookingRouter.post("/quote", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(FareQuoteValidator), asyncHandler(bookingController.quoteFare));

/**
 * @swagger
 * /bookings/number/{bookingNumber}:
 *   get:
 *     summary: Look a booking up by its number
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     description: What a dispatcher uses when a caller quotes GADDI-20261207-0001 over the phone.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: bookingNumber
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Booking fetched successfully
 *       404:
 *         description: Booking not found
 */
bookingRouter.get("/number/:bookingNumber", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(bookingController.getByNumber));

/**
 * @swagger
 * /bookings:
 *   post:
 *     summary: Create an advance booking
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       The booking number is generated server-side (GADDI-yyyymmdd-0001) and the fare is quoted from the
 *       cab class unless a line is supplied. The pickup must be in the future. Supplying a driver and a
 *       cab assigns the booking at once, and is refused if either is already committed to an overlapping trip.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - customerName
 *               - customerPhone
 *               - pickupAddress
 *               - pickupAt
 *               - vehicleTypeId
 *             properties:
 *               tripType:
 *                 type: string
 *                 enum: [ONE_WAY, ROUND_TRIP, HOURLY, AIRPORT_PICKUP, AIRPORT_DROP, OUTSTATION]
 *               customerName:
 *                 type: string
 *               customerPhone:
 *                 type: string
 *                 example: "9876543210"
 *               customerEmail:
 *                 type: string
 *               pickupAddress:
 *                 type: string
 *               dropAddress:
 *                 type: string
 *               pickupAt:
 *                 type: string
 *                 format: date-time
 *               returnAt:
 *                 type: string
 *                 format: date-time
 *               vehicleTypeId:
 *                 type: integer
 *               driverId:
 *                 type: integer
 *               vehicleId:
 *                 type: integer
 *               estimatedDistanceKm:
 *                 type: number
 *               passengerCount:
 *                 type: integer
 *               advancePaid:
 *                 type: number
 *               paymentMode:
 *                 type: string
 *                 enum: [CASH, CARD, UPI, NETBANKING, WALLET, CORPORATE]
 *     responses:
 *       201:
 *         description: Booking created successfully
 *       400:
 *         description: Validation failed
 *       409:
 *         description: Driver or cab already booked for that window
 */
bookingRouter.post("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(BookingValidator), asyncHandler(bookingController.create));

/**
 * @swagger
 * /bookings:
 *   get:
 *     summary: List bookings
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     description: Unsorted, the list leads with the nearest pickup - the dispatcher's question is "what is coming up".
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, CONFIRMED, ASSIGNED, ON_TRIP, COMPLETED, CANCELLED, NO_SHOW]
 *       - in: query
 *         name: tripType
 *         schema:
 *           type: string
 *           enum: [ONE_WAY, ROUND_TRIP, HOURLY, AIRPORT_PICKUP, AIRPORT_DROP, OUTSTATION]
 *       - in: query
 *         name: paymentStatus
 *         schema:
 *           type: string
 *           enum: [UNPAID, PARTIALLY_PAID, PAID, REFUNDED]
 *       - in: query
 *         name: driverId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: pickupFrom
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: pickupTo
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: upcomingOnly
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: todayOnly
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Matches booking number, customer, phone, addresses, driver or registration
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: recordPerPage
 *         schema:
 *           type: integer
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [bookingNumber, pickupAt, status, tripType, customerName, totalFare, createdAt, updatedAt]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Bookings fetched successfully
 */
bookingRouter.get("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(bookingController.getAll));

/**
 * @swagger
 * /bookings/{id}:
 *   get:
 *     summary: Read one booking
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     description: Includes the full fare breakdown and the status history.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Booking fetched successfully
 *       404:
 *         description: Booking not found
 */
bookingRouter.get("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(bookingController.getById));

/**
 * @swagger
 * /bookings/{id}:
 *   put:
 *     summary: Update a booking
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Omitted fields are left unchanged. The fare is recomputed from the merged record, and balanceDue is
 *       always derived. A completed or cancelled booking can no longer be edited.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Booking updated successfully
 *       409:
 *         description: Booking is closed, or the new window clashes
 */
bookingRouter.put("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(UpdateBookingValidator), asyncHandler(bookingController.update));

/**
 * @swagger
 * /bookings/{id}/assign:
 *   put:
 *     summary: Assign a driver and cab
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Moves the booking to ASSIGNED and stamps assignedAt. Refused when the driver is suspended, the cab
 *       is not active, or either is already committed to an overlapping trip.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - driverId
 *               - vehicleId
 *             properties:
 *               driverId:
 *                 type: integer
 *               vehicleId:
 *                 type: integer
 *               note:
 *                 type: string
 *     responses:
 *       200:
 *         description: Driver and cab assigned successfully
 *       409:
 *         description: Already booked, suspended or inactive
 */
bookingRouter.put("/:id/assign", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(AssignBookingValidator), asyncHandler(bookingController.assign));

/**
 * @swagger
 * /bookings/{id}/status:
 *   put:
 *     summary: Move a booking along its lifecycle
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       PENDING to CONFIRMED to ASSIGNED to ON_TRIP to COMPLETED, with CANCELLED and NO_SHOW reachable from any
 *       open state. COMPLETED, CANCELLED and NO_SHOW are final. Every accepted move writes a history row, and
 *       cancelling requires a reason.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, CONFIRMED, ASSIGNED, ON_TRIP, COMPLETED, CANCELLED, NO_SHOW]
 *               note:
 *                 type: string
 *               cancellationReason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Booking status updated successfully
 *       409:
 *         description: That move is not allowed from the current status
 */
bookingRouter.put("/:id/status", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(UpdateBookingStatusValidator), asyncHandler(bookingController.changeStatus));

/**
 * @swagger
 * /bookings/{id}:
 *   delete:
 *     summary: Delete a booking
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     description: Soft delete - the row keeps its booking number so it can be restored.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Booking deleted successfully
 *       404:
 *         description: Booking not found
 */
bookingRouter.delete("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(bookingController.delete));

export default bookingRouter;
