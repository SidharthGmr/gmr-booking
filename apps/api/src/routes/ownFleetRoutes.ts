import {
  CreateFleetBookingValidator,
  CreateFleetCarValidator,
  CreateFleetDriverValidator,
  FleetTripActionValidator,
  UpdateFleetBookingStatusValidator,
  UpdateFleetBookingValidator,
  UpdateFleetCarValidator,
  UpdateFleetDriverValidator,
} from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { OwnFleetController } from "../controllers/own-fleet.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { tripLinkLimiter } from "../middleware/rateLimiter.middleware";
import { validate } from "../middleware/validate";

const fleetRouter = Router();
const fleetController = container.get<OwnFleetController>(TYPES.OwnFleetController);

// The own fleet is the company's own property and its own money. An editor has no part in
// it, and a partner driver certainly does not: these are not their cars.
const FLEET_ROLES = [Role.SUPER_ADMIN, Role.ADMIN, Role.FLEET_OWNER];

/**
 * @swagger
 * tags:
 *   - name: Own fleet
 *     description: Company-owned cars, employed drivers and counter rentals
 *   - name: Trip link
 *     description: The fleet driver's page, opened from a token rather than a login
 */

/* --------------------------------------------------------------------- cars */

/**
 * @swagger
 * /fleet/cars:
 *   get:
 *     summary: List fleet cars
 *     tags: [Own fleet]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Plate, make or model
 *       - in: query
 *         name: isActive
 *         schema: { type: boolean }
 *     responses:
 *       200: { description: Fleet cars fetched successfully }
 */
fleetRouter.get("/cars", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.getCars));

/**
 * @swagger
 * /fleet/cars/{id}:
 *   get:
 *     summary: One fleet car
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Fleet car fetched successfully }
 *       404: { description: Not found }
 */
fleetRouter.get("/cars/:id", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.getCarById));

/**
 * @swagger
 * /fleet/cars:
 *   post:
 *     summary: Add a fleet car
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: Fleet cars never appear in the public booking flow; they are rented at the counter.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *     responses:
 *       201: { description: Fleet car added successfully }
 *       409: { description: That registration already exists }
 */
fleetRouter.post("/cars", authenticateToken, authorization(FLEET_ROLES), validate(CreateFleetCarValidator), asyncHandler(fleetController.createCar));

/**
 * @swagger
 * /fleet/cars/{id}:
 *   patch:
 *     summary: Edit a fleet car
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: Deactivating is refused while the car still has bookings to run.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Fleet car updated successfully }
 *       409: { description: The car has bookings still to run }
 */
fleetRouter.patch("/cars/:id", authenticateToken, authorization(FLEET_ROLES), validate(UpdateFleetCarValidator), asyncHandler(fleetController.updateCar));

/**
 * @swagger
 * /fleet/cars/{id}:
 *   delete:
 *     summary: Delete a fleet car
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: Only a car with no booking history at all. Otherwise deactivate it.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Fleet car deleted successfully }
 *       409: { description: The car has booking history }
 */
fleetRouter.delete("/cars/:id", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.deleteCar));

/* ------------------------------------------------------------------ drivers */

/**
 * @swagger
 * /fleet/drivers:
 *   get:
 *     summary: List fleet drivers
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: Employed drivers. They hold no login; they work from trip links.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *     responses:
 *       200: { description: Fleet drivers fetched successfully }
 */
fleetRouter.get("/drivers", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.getDrivers));

/**
 * @swagger
 * /fleet/drivers/{id}:
 *   get:
 *     summary: One fleet driver
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Fleet driver fetched successfully }
 */
fleetRouter.get("/drivers/:id", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.getDriverById));

/**
 * @swagger
 * /fleet/drivers:
 *   post:
 *     summary: Add a fleet driver
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *     responses:
 *       201: { description: Fleet driver added successfully }
 *       409: { description: That phone or licence number already exists }
 */
fleetRouter.post("/drivers", authenticateToken, authorization(FLEET_ROLES), validate(CreateFleetDriverValidator), asyncHandler(fleetController.createDriver));

/**
 * @swagger
 * /fleet/drivers/{id}:
 *   patch:
 *     summary: Edit a fleet driver
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Fleet driver updated successfully }
 *       409: { description: Duplicate details, or bookings still to run }
 */
fleetRouter.patch("/drivers/:id", authenticateToken, authorization(FLEET_ROLES), validate(UpdateFleetDriverValidator), asyncHandler(fleetController.updateDriver));

/**
 * @swagger
 * /fleet/drivers/{id}:
 *   delete:
 *     summary: Delete a fleet driver
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Fleet driver deleted successfully }
 *       409: { description: The driver has booking history }
 */
fleetRouter.delete("/drivers/:id", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.deleteDriver));

/* ----------------------------------------------------------------- schedule */

/**
 * @swagger
 * /fleet/schedule:
 *   get:
 *     summary: The day's schedule, one row per car
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: query
 *         name: date
 *         schema: { type: string, example: "2026-12-11" }
 *         description: Defaults to today in the fleet's time zone
 *     responses:
 *       200: { description: Schedule fetched successfully }
 */
fleetRouter.get("/schedule", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.getSchedule));

/**
 * @swagger
 * /fleet/availability:
 *   get:
 *     summary: Which cars are free for a proposed window
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: A hint for the form. The booking itself is re-checked under a lock.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: query
 *         name: date
 *         schema: { type: string }
 *       - in: query
 *         name: isFullDay
 *         schema: { type: boolean }
 *       - in: query
 *         name: startTime
 *         schema: { type: string, example: "09:00" }
 *       - in: query
 *         name: endTime
 *         schema: { type: string, example: "13:00" }
 *     responses:
 *       200: { description: Availability fetched successfully }
 */
fleetRouter.get("/availability", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.getAvailability));

/* ------------------------------------------------------- returning empty */

/**
 * @swagger
 * /fleet/returning-empty:
 *   get:
 *     summary: Cars driving home empty right now
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *     responses:
 *       200: { description: Returning-empty cars fetched successfully }
 */
// No role gate, only a session: the empty-cab board is the one fleet screen everyone may
// read - every fleet owner, the office, editors, customers and drivers alike. What can be
// done about an empty cab stays scoped: booking its return needs the car to be yours.
fleetRouter.get("/returning-empty", authenticateToken, asyncHandler(fleetController.getReturningEmpty));

/* ----------------------------------------------------------------- rentals */

/**
 * @swagger
 * /fleet/bookings:
 *   get:
 *     summary: List counter rentals
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [CONFIRMED, ON_TRIP, COMPLETED, CANCELLED] }
 *       - in: query
 *         name: bookingDate
 *         schema: { type: string }
 *         description: One day; omit for every date
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Reference, customer, phone, address or plate
 *     responses:
 *       200: { description: Fleet bookings fetched successfully }
 */
fleetRouter.get("/bookings", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.getBookings));

/**
 * @swagger
 * /fleet/bookings/{id}:
 *   get:
 *     summary: One rental
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Fleet booking fetched successfully }
 */
fleetRouter.get("/bookings/:id", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.getBookingById));

/**
 * @swagger
 * /fleet/bookings/{id}/return-leg:
 *   get:
 *     summary: The booking form's starting values for the drive home
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: Saves nothing; the draft is posted back to /fleet/bookings like any other.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Return-leg draft ready }
 *       409: { description: A return customer is already booked }
 */
fleetRouter.get("/bookings/:id/return-leg", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.getReturnLegDraft));

/**
 * @swagger
 * /fleet/bookings:
 *   post:
 *     summary: Book a fleet car at the counter
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: >
 *       Today or tomorrow only. The clash check is re-run under a row lock on the car and
 *       the driver, so two staff booking at the same instant cannot both succeed.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *     responses:
 *       201: { description: Booking confirmed }
 *       409: { description: The car or driver is already booked for part of that time }
 */
fleetRouter.post("/bookings", authenticateToken, authorization(FLEET_ROLES), validate(CreateFleetBookingValidator), asyncHandler(fleetController.createBooking));

/**
 * @swagger
 * /fleet/bookings/{id}:
 *   patch:
 *     summary: Edit a confirmed rental
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: Moving it in time, or changing car or driver, re-runs the clash check.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Booking updated successfully }
 *       409: { description: Not editable, or the new window clashes }
 */
fleetRouter.patch("/bookings/:id", authenticateToken, authorization(FLEET_ROLES), validate(UpdateFleetBookingValidator), asyncHandler(fleetController.updateBooking));

/**
 * @swagger
 * /fleet/bookings/{id}/status:
 *   patch:
 *     summary: Start, complete or cancel a rental
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: Completing a one-way trip puts the car on the returning-empty board.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Booking updated successfully }
 *       409: { description: That move is not allowed from this status }
 */
fleetRouter.patch(
  "/bookings/:id/status",
  authenticateToken,
  authorization(FLEET_ROLES),
  validate(UpdateFleetBookingStatusValidator),
  asyncHandler(fleetController.setBookingStatus)
);

/**
 * @swagger
 * /fleet/bookings/{id}/back-at-base:
 *   post:
 *     summary: Mark an empty car home
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Car marked back at base }
 *       409: { description: Already back at base }
 */
fleetRouter.post("/bookings/:id/back-at-base", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.markBackAtBase));

/**
 * @swagger
 * /fleet/bookings/{id}/trip-link:
 *   post:
 *     summary: Issue a new trip link
 *     tags: [Own fleet]
 *     security: [{ bearerAuth: [] }]
 *     description: The old link stops working immediately.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: A new trip link has been issued }
 */
fleetRouter.post("/bookings/:id/trip-link", authenticateToken, authorization(FLEET_ROLES), asyncHandler(fleetController.rotateTripToken));

export default fleetRouter;

/* --------------------------------------------------------------- trip link */

/**
 * The fleet driver's own router.
 *
 * Mounted separately because it is the one part of the API with no bearer token and no
 * role: a fleet driver has no account. The token in the URL is the whole credential, so
 * this router is rate-limited hard, and the DTO it answers with carries no price, no
 * notes and nothing about any other booking.
 *
 * It is still behind the global clientId gate, because it is mounted inside the main
 * router. That is deliberate - the driver opens the link in the web app, which sends the
 * header - but it does mean this is not a route a bare `curl` can reach in production.
 */
export const tripLinkRouter = Router();

/**
 * @swagger
 * /trip/{token}:
 *   get:
 *     summary: The driver's trip page
 *     tags: [Trip link]
 *     description: >
 *       No sign-in and no role: the token in the URL is the whole credential. The global
 *       clientId header still applies, as it does to every route outside /health and the
 *       docs. The link expires at the end of the day after the trip, a cancelled booking
 *       says so, and an unknown token is refused. Limited to 30 requests a minute.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Trip fetched successfully }
 *       400: { description: Cancelled or expired }
 *       404: { description: Not a valid link }
 */
tripLinkRouter.get("/:token", tripLinkLimiter, asyncHandler(fleetController.getTrip));

/**
 * @swagger
 * /trip/{token}/action:
 *   post:
 *     summary: Report the next step
 *     tags: [Trip link]
 *     description: Out-of-order or repeated steps are refused. Needs the clientId header, no sign-in.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: token
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [action]
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [START, DROPPED, REACHED_DESTINATION, COMPLETE, BACK_AT_BASE]
 *     responses:
 *       200: { description: The office has been updated }
 *       409: { description: That step has already been taken }
 */
tripLinkRouter.post("/:token/action", tripLinkLimiter, validate(FleetTripActionValidator), asyncHandler(fleetController.applyTripAction));
