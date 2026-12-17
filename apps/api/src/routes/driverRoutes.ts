import { DriverValidator, DriverVerificationValidator, UpdateDriverValidator } from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { DriverController } from "../controllers/driver.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const driverRouter = Router();
const driverController = container.get<DriverController>(TYPES.DriverController);

const BOOKING_ADMIN_ROLES = [Role.SUPER_ADMIN, Role.ADMIN];

/**
 * @swagger
 * tags:
 *   - name: Driver
 *     description: Drivers on the fleet
 */

/**
 * @swagger
 * /drivers/options:
 *   get:
 *     summary: Drivers for the booking form's picker
 *     tags: [Driver]
 *     security:
 *       - bearerAuth: []
 *     description: Suspended drivers are left out; they cannot be assigned a booking.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Drivers fetched successfully
 */
// Before `/:id`, or "options" is parsed as an id.
driverRouter.get("/options", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(driverController.getOptions));

/**
 * @swagger
 * /drivers:
 *   post:
 *     summary: Add a driver
 *     tags: [Driver]
 *     security:
 *       - bearerAuth: []
 *     description: The phone number and licence number are unique across the fleet.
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
 *               - name
 *               - phone
 *               - licenseNumber
 *             properties:
 *               name:
 *                 type: string
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               email:
 *                 type: string
 *               licenseNumber:
 *                 type: string
 *               licenseExpiry:
 *                 type: string
 *                 format: date
 *               city:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [AVAILABLE, ON_TRIP, OFF_DUTY, ON_LEAVE, SUSPENDED]
 *     responses:
 *       201:
 *         description: Driver added successfully
 *       409:
 *         description: Phone or licence number already registered
 */
driverRouter.post("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(DriverValidator), asyncHandler(driverController.create));

/**
 * @swagger
 * /drivers:
 *   get:
 *     summary: List drivers
 *     tags: [Driver]
 *     security:
 *       - bearerAuth: []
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
 *           enum: [AVAILABLE, ON_TRIP, OFF_DUTY, ON_LEAVE, SUSPENDED]
 *       - in: query
 *         name: licenceExpiringSoon
 *         schema:
 *           type: boolean
 *         description: Licences already lapsed or lapsing within 30 days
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
 *         description: Drivers fetched successfully
 */
driverRouter.get("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(driverController.getAll));

/**
 * @swagger
 * /drivers/{id}:
 *   get:
 *     summary: Read one driver
 *     tags: [Driver]
 *     security:
 *       - bearerAuth: []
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
 *         description: Driver fetched successfully
 *       404:
 *         description: Driver not found
 */
driverRouter.get("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(driverController.getById));

/**
 * @swagger
 * /drivers/{id}:
 *   put:
 *     summary: Update a driver
 *     tags: [Driver]
 *     security:
 *       - bearerAuth: []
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
 *         description: Driver updated successfully
 *       409:
 *         description: Phone or licence number already registered
 */
driverRouter.put("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(UpdateDriverValidator), asyncHandler(driverController.update));

/**
 * @swagger
 * /drivers/{id}:
 *   delete:
 *     summary: Remove a driver
 *     tags: [Driver]
 *     security:
 *       - bearerAuth: []
 *     description: Soft delete, and refused while the driver still has an open booking.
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
 *         description: Driver removed successfully
 *       409:
 *         description: Driver still has open bookings
 */
/**
 * @swagger
 * /drivers/{id}/verification:
 *   patch:
 *     summary: Approve or reject a driver
 *     tags: [Driver]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       The only endpoint that can set a driver's verification. A driver editing their own profile
 *       cannot reach it. Anything other than APPROVED also forces them offline, and the change is
 *       refused outright while they are mid-ride - pulling a driver off a trip in progress would
 *       strand the passenger.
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
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [verificationStatus]
 *             properties:
 *               verificationStatus: { type: string, enum: [PENDING, APPROVED, REJECTED] }
 *               verificationNotes: { type: string }
 *     responses:
 *       200:
 *         description: Driver verification updated
 *       409:
 *         description: The driver is on a ride
 */
driverRouter.patch(
  "/:id/verification",
  authenticateToken,
  authorization(BOOKING_ADMIN_ROLES),
  validate(DriverVerificationValidator),
  asyncHandler(driverController.setVerification)
);

/**
 * @swagger
 * /drivers/{id}/rating:
 *   get:
 *     summary: A driver's rating
 *     tags: [Driver]
 *     security:
 *       - bearerAuth: []
 *     description: The average is null until the first rating - an unrated driver is not a zero-star driver.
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
 *         description: Driver rating fetched successfully
 */
driverRouter.get("/:id/rating", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(driverController.getRating));

driverRouter.delete("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(driverController.delete));

export default driverRouter;
