import { CancelBookingValidator, FareEstimateValidator, RideBookingValidator } from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { PaymentController } from "../controllers/payment.controller";
import { RideController } from "../controllers/ride.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const rideRouter = Router();
const rideController = container.get<RideController>(TYPES.RideController);
const paymentController = container.get<PaymentController>(TYPES.PaymentController);

// USER is the legacy customer role, kept so accounts created before the taxi module can
// still book. Admins are included deliberately: an administrator trying the customer
// journey should not be locked out of it.
const CUSTOMER_ROLES = [Role.CUSTOMER, Role.USER, Role.SUPER_ADMIN, Role.ADMIN];

// Anyone signed in may price a trip, drivers included - a quote writes nothing.
const QUOTE_ROLES = [Role.CUSTOMER, Role.USER, Role.DRIVER, Role.EDITOR, Role.SUPER_ADMIN, Role.ADMIN];

/**
 * @swagger
 * tags:
 *   - name: Ride
 *     description: The customer's own rides
 */

/**
 * @swagger
 * /rides/estimate:
 *   post:
 *     summary: Price a trip across every cab class
 *     tags: [Ride]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Returns one priced option per published cab class, cheapest first, each flagged with
 *       whether a driver is currently online to take it. Nothing is saved, and the figures are
 *       recomputed when the ride is actually booked - a quote is never trusted as the price.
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
 *             required: [pickupLatitude, pickupLongitude, dropLatitude, dropLongitude]
 *             properties:
 *               pickupLatitude: { type: number }
 *               pickupLongitude: { type: number }
 *               dropLatitude: { type: number }
 *               dropLongitude: { type: number }
 *               pickupAt: { type: string, format: date-time }
 *     responses:
 *       200:
 *         description: Fare estimated successfully
 */
rideRouter.post("/estimate", authenticateToken, authorization(QUOTE_ROLES), validate(FareEstimateValidator), asyncHandler(rideController.estimate));

/**
 * @swagger
 * /rides:
 *   post:
 *     summary: Book a ride
 *     tags: [Ride]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       The fare is computed on the server from the coordinates and the fare rule in force; any
 *       amount in the request body is ignored. The ride is created unassigned and offered to
 *       every eligible driver until one accepts.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       201:
 *         description: Ride requested
 *       409:
 *         description: You already have a ride in progress
 */
rideRouter.post("/", authenticateToken, authorization(CUSTOMER_ROLES), validate(RideBookingValidator), asyncHandler(rideController.create));

/**
 * @swagger
 * /rides:
 *   get:
 *     summary: My rides
 *     tags: [Ride]
 *     security:
 *       - bearerAuth: []
 *     description: Scoped to the signed-in account. There is no parameter for whose rides to read.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Rides fetched successfully
 */
rideRouter.get("/", authenticateToken, authorization(CUSTOMER_ROLES), asyncHandler(rideController.getMine));

/**
 * @swagger
 * /rides/active:
 *   get:
 *     summary: The ride I am on right now
 *     tags: [Ride]
 *     security:
 *       - bearerAuth: []
 *     description: Polled by the tracking screen. `data` is null when there is nothing in progress.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Active ride fetched successfully
 */
rideRouter.get("/active", authenticateToken, authorization(CUSTOMER_ROLES), asyncHandler(rideController.getActive));

/**
 * @swagger
 * /rides/dashboard:
 *   get:
 *     summary: My ride figures
 *     tags: [Ride]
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
 *         description: Dashboard fetched successfully
 */
rideRouter.get("/dashboard", authenticateToken, authorization(CUSTOMER_ROLES), asyncHandler(rideController.getDashboard));

/**
 * @swagger
 * /rides/payments:
 *   get:
 *     summary: My receipts
 *     tags: [Ride]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       The signed-in rider's own payments, newest first. Scoped to the caller by the
 *       service, so a customerId in the query changes nothing. The whole ledger lives at
 *       GET /payments and stays behind the admin roles.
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
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: recordPerPage
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Payments fetched successfully
 */
rideRouter.get("/payments", authenticateToken, authorization(CUSTOMER_ROLES), asyncHandler(paymentController.getMine));

/**
 * @swagger
 * /rides/{id}:
 *   get:
 *     summary: One of my rides
 *     tags: [Ride]
 *     security:
 *       - bearerAuth: []
 *     description: A ride belonging to somebody else answers 404, not 403 - its existence is not public.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ride fetched successfully
 *       404:
 *         description: Ride not found
 */
rideRouter.get("/:id", authenticateToken, authorization(CUSTOMER_ROLES), asyncHandler(rideController.getById));

/**
 * @swagger
 * /rides/{id}/cancel:
 *   patch:
 *     summary: Cancel my ride
 *     tags: [Ride]
 *     security:
 *       - bearerAuth: []
 *     description: Allowed until the meter starts. Once the ride is under way it is no longer cancellable here.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ride cancelled
 *       409:
 *         description: Too late to cancel
 */
rideRouter.patch("/:id/cancel", authenticateToken, authorization(CUSTOMER_ROLES), validate(CancelBookingValidator), asyncHandler(rideController.cancel));

export default rideRouter;
