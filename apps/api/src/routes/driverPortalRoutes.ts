import { ConfirmCashPaymentValidator, DriverVehicleValidator, UpdateDriverProfileValidator, UpdateDriverVehicleValidator, UpdateRideStatusValidator } from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { DriverPortalController } from "../controllers/driver-portal.controller";
import { PaymentController } from "../controllers/payment.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const driverPortalRouter = Router();
const driverPortalController = container.get<DriverPortalController>(TYPES.DriverPortalController);
const paymentController = container.get<PaymentController>(TYPES.PaymentController);

// Only a driver may use these. An admin acting for a driver does so through the admin
// endpoints, which record who really did it.
const DRIVER_ONLY = [Role.DRIVER];

/**
 * @swagger
 * tags:
 *   - name: Driver portal
 *     description: What a signed-in driver can do for themselves
 */

/**
 * @swagger
 * /driver/profile:
 *   get:
 *     summary: My driver profile
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: Profile, availability, trips, rating, earnings collected and the id of any ride in progress.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Profile fetched successfully
 */
driverPortalRouter.get("/profile", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.getProfile));

/**
 * @swagger
 * /driver/profile:
 *   patch:
 *     summary: Update my details
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Changing the licence number sends the account back to PENDING verification - a licence
 *       an administrator has not seen is not a licence that has been checked.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
driverPortalRouter.patch(
  "/profile",
  authenticateToken,
  authorization(DRIVER_ONLY),
  validate(UpdateDriverProfileValidator),
  asyncHandler(driverPortalController.updateProfile)
);

/**
 * @swagger
 * /driver/availability:
 *   get:
 *     summary: Am I online?
 *     tags: [Driver portal]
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
 *         description: Availability fetched successfully
 */
driverPortalRouter.get("/availability", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.getAvailability));

/**
 * @swagger
 * /driver/availability:
 *   patch:
 *     summary: Go online or offline
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: Refused until an administrator has approved the account, and while suspended.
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
 *             required: [isOnline]
 *             properties:
 *               isOnline: { type: boolean }
 *     responses:
 *       200:
 *         description: Availability updated
 *       403:
 *         description: Not approved to drive yet
 */
driverPortalRouter.patch("/availability", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.setAvailability));

/**
 * @swagger
 * /driver/requests:
 *   get:
 *     summary: Open ride requests
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Unassigned rides, oldest pickup first, minus any this driver has passed on. The customer's
 *       phone number is not included - a driver gets it when the ride is theirs.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Ride requests fetched successfully
 */
driverPortalRouter.get("/requests", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.getRequests));

/**
 * @swagger
 * /driver/requests/{bookingId}/accept:
 *   post:
 *     summary: Take a ride
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       First to commit wins. The claim is a conditional UPDATE that only matches a ride still
 *       pending and unassigned, so two drivers accepting at the same instant cannot both get it -
 *       the loser is answered 409 and the ride is never half-assigned.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: The ride is yours
 *       409:
 *         description: Another driver got there first
 */
driverPortalRouter.post("/requests/:bookingId/accept", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.accept));

/**
 * @swagger
 * /driver/requests/{bookingId}/reject:
 *   post:
 *     summary: Pass on a ride
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: It leaves this driver's feed for good and stays open to everybody else.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Request passed on
 */
driverPortalRouter.post("/requests/:bookingId/reject", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.reject));

/**
 * @swagger
 * /driver/rides/active:
 *   get:
 *     summary: The ride I am on
 *     tags: [Driver portal]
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
 *         description: Active ride fetched successfully
 */
driverPortalRouter.get("/rides/active", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.getActiveRide));

/**
 * @swagger
 * /driver/rides:
 *   get:
 *     summary: My trip history
 *     tags: [Driver portal]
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
 *         description: Rides fetched successfully
 */
driverPortalRouter.get("/rides", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.getRides));

/**
 * @swagger
 * /driver/rides/{bookingId}/status:
 *   patch:
 *     summary: Move my ride along
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       ARRIVED, then ON_TRIP, then COMPLETED, and only on this driver's own ride. Any other move
 *       is refused with 409. Completing with a measured distance re-prices the trip from the same
 *       card that quoted it; the driver never names the fare.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ride updated successfully
 *       403:
 *         description: That ride belongs to another driver
 *       409:
 *         description: Not a legal move from where the ride is
 */
driverPortalRouter.patch(
  "/rides/:bookingId/status",
  authenticateToken,
  authorization(DRIVER_ONLY),
  validate(UpdateRideStatusValidator),
  asyncHandler(driverPortalController.updateRideStatus)
);

/**
 * @swagger
 * /driver/rides/{bookingId}/collect-cash:
 *   post:
 *     summary: Record the cash I collected
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Only on a completed ride of this driver's own, and only once - the ledger row is unique per
 *       booking, so a second attempt is refused by the database rather than by a check. The amount
 *       is the booking's balance; a driver cannot name their own figure.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Payment recorded
 *       409:
 *         description: Already paid, or the ride is not finished
 */
driverPortalRouter.post(
  "/rides/:bookingId/collect-cash",
  authenticateToken,
  authorization(DRIVER_ONLY),
  validate(ConfirmCashPaymentValidator),
  asyncHandler(paymentController.confirmCash)
);

/**
 * @swagger
 * /driver/reviews:
 *   get:
 *     summary: What riders said about me
 *     tags: [Driver portal]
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
 *         description: Reviews fetched successfully
 */
driverPortalRouter.get("/reviews", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.getReviews));

/**
 * @swagger
 * /driver/vehicle-types:
 *   get:
 *     summary: Published cab classes, for filing a vehicle under
 *     tags: [Driver portal]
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
 *         description: Cab classes fetched successfully
 */
driverPortalRouter.get("/vehicle-types", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.getVehicleTypes));

/**
 * @swagger
 * /driver/vehicles:
 *   get:
 *     summary: My garage
 *     tags: [Driver portal]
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
 *         description: Vehicles fetched successfully
 */
driverPortalRouter.get("/vehicles", authenticateToken, authorization(DRIVER_ONLY), asyncHandler(driverPortalController.getVehicles));

/**
 * @swagger
 * /driver/vehicles:
 *   post:
 *     summary: Register my cab
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       The cab is registered onto the signed-in driver - there is no field for whose it is.
 *       A driver's first cab becomes their active vehicle automatically.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       201:
 *         description: Vehicle added
 *       409:
 *         description: That registration is already on the fleet
 */
driverPortalRouter.post(
  "/vehicles",
  authenticateToken,
  authorization(DRIVER_ONLY),
  validate(DriverVehicleValidator),
  asyncHandler(driverPortalController.addVehicle)
);

/**
 * @swagger
 * /driver/vehicles/{vehicleId}:
 *   patch:
 *     summary: Edit my cab
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: Another driver's cab answers 404 - whose cabs exist is not public.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Vehicle updated successfully
 */
driverPortalRouter.patch(
  "/vehicles/:vehicleId",
  authenticateToken,
  authorization(DRIVER_ONLY),
  validate(UpdateDriverVehicleValidator),
  asyncHandler(driverPortalController.updateVehicle)
);

/**
 * @swagger
 * /driver/vehicles/{vehicleId}/activate:
 *   post:
 *     summary: Make this my active cab
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: The cab a ride goes out on. Refused mid-ride and on a cab in maintenance.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Active cab changed
 *       409:
 *         description: Mid-ride, or the cab is not roadworthy
 */
driverPortalRouter.post(
  "/vehicles/:vehicleId/activate",
  authenticateToken,
  authorization(DRIVER_ONLY),
  asyncHandler(driverPortalController.setActiveVehicle)
);

/**
 * @swagger
 * /driver/vehicles/{vehicleId}:
 *   delete:
 *     summary: Remove my cab
 *     tags: [Driver portal]
 *     security:
 *       - bearerAuth: []
 *     description: Refused while the cab is on an open booking.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Vehicle removed
 *       409:
 *         description: The cab has open bookings
 */
driverPortalRouter.delete(
  "/vehicles/:vehicleId",
  authenticateToken,
  authorization(DRIVER_ONLY),
  asyncHandler(driverPortalController.removeVehicle)
);

export default driverPortalRouter;
