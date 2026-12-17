import { UpdateVehicleValidator, VehicleValidator } from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { VehicleController } from "../controllers/vehicle.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const vehicleRouter = Router();
const vehicleController = container.get<VehicleController>(TYPES.VehicleController);

const BOOKING_ADMIN_ROLES = [Role.SUPER_ADMIN, Role.ADMIN];

/**
 * @swagger
 * tags:
 *   - name: Vehicle
 *     description: Cabs on the fleet
 */

/**
 * @swagger
 * /vehicles/options:
 *   get:
 *     summary: Cabs for the booking form's picker
 *     tags: [Vehicle]
 *     security:
 *       - bearerAuth: []
 *     description: Active cabs only - one in maintenance or retired cannot take a booking.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Cabs fetched successfully
 */
vehicleRouter.get("/options", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(vehicleController.getOptions));

/**
 * @swagger
 * /vehicles:
 *   post:
 *     summary: Add a cab
 *     tags: [Vehicle]
 *     security:
 *       - bearerAuth: []
 *     description: The registration is normalised to uppercase with separators stripped, and is unique.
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
 *               - registrationNumber
 *               - vehicleTypeId
 *             properties:
 *               registrationNumber:
 *                 type: string
 *                 example: MH12AB1234
 *               vehicleTypeId:
 *                 type: integer
 *               driverId:
 *                 type: integer
 *               make:
 *                 type: string
 *               model:
 *                 type: string
 *               seatingCapacity:
 *                 type: integer
 *               fuelType:
 *                 type: string
 *                 enum: [PETROL, DIESEL, CNG, ELECTRIC, HYBRID]
 *               insuranceExpiry:
 *                 type: string
 *                 format: date
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, MAINTENANCE, INACTIVE, RETIRED]
 *     responses:
 *       201:
 *         description: Cab added successfully
 *       409:
 *         description: Registration already on the fleet
 */
vehicleRouter.post("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(VehicleValidator), asyncHandler(vehicleController.create));

/**
 * @swagger
 * /vehicles:
 *   get:
 *     summary: List cabs
 *     tags: [Vehicle]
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
 *           enum: [ACTIVE, MAINTENANCE, INACTIVE, RETIRED]
 *       - in: query
 *         name: vehicleTypeId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: documentsExpiringSoon
 *         schema:
 *           type: boolean
 *         description: Insurance, fitness, permit or PUC lapsed or lapsing within 30 days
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
 *         description: Cabs fetched successfully
 */
vehicleRouter.get("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(vehicleController.getAll));

/**
 * @swagger
 * /vehicles/{id}:
 *   get:
 *     summary: Read one cab
 *     tags: [Vehicle]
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
 *         description: Cab fetched successfully
 *       404:
 *         description: Cab not found
 */
vehicleRouter.get("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(vehicleController.getById));

/**
 * @swagger
 * /vehicles/{id}:
 *   put:
 *     summary: Update a cab
 *     tags: [Vehicle]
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
 *         description: Cab updated successfully
 *       409:
 *         description: Registration already on the fleet
 */
vehicleRouter.put("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(UpdateVehicleValidator), asyncHandler(vehicleController.update));

/**
 * @swagger
 * /vehicles/{id}:
 *   delete:
 *     summary: Remove a cab
 *     tags: [Vehicle]
 *     security:
 *       - bearerAuth: []
 *     description: Soft delete, and refused while the cab still has an open booking.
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
 *         description: Cab removed successfully
 *       409:
 *         description: Cab still has open bookings
 */
vehicleRouter.delete("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(vehicleController.delete));

export default vehicleRouter;
