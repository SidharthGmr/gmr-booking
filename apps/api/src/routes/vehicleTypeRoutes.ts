import { UpdateVehicleTypeValidator, VehicleTypeValidator } from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { VehicleTypeController } from "../controllers/vehicle-type.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const vehicleTypeRouter = Router();
const vehicleTypeController = container.get<VehicleTypeController>(TYPES.VehicleTypeController);

// The booking modules are admin-only. Editors are a content role and get nothing here.
const BOOKING_ADMIN_ROLES = [Role.SUPER_ADMIN, Role.ADMIN];

/**
 * @swagger
 * tags:
 *   - name: VehicleType
 *     description: Cab classes and their price cards
 */

/**
 * @swagger
 * /vehicle-types:
 *   post:
 *     summary: Create a cab class
 *     tags: [VehicleType]
 *     security:
 *       - bearerAuth: []
 *     description: The slug is derived from the name when omitted, and suffixed if taken.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: Sedan AC
 *               slug:
 *                 type: string
 *               passengerCapacity:
 *                 type: integer
 *               luggageCapacity:
 *                 type: integer
 *               baseFare:
 *                 type: number
 *               baseKm:
 *                 type: number
 *               perKmRate:
 *                 type: number
 *               minimumFare:
 *                 type: number
 *               nightSurchargePercent:
 *                 type: number
 *               status:
 *                 type: string
 *                 enum: [Draft, Published, Trash]
 *     responses:
 *       201:
 *         description: Cab class created successfully
 *       400:
 *         description: Validation failed
 *       403:
 *         description: Not enough permissions
 */
/**
 * @swagger
 * /vehicle-types/rate-card:
 *   get:
 *     summary: The public rate card
 *     tags: [Vehicle type]
 *     description: >
 *       No token: a taxi firm's fares are public by nature, and this returns only what a rider
 *       needs - seats, luggage, base fare, per-km rate and the class minimum - from the same
 *       columns a real quote is priced from, so the site cannot advertise a price the booking
 *       would not honour. Each class also says whether a driver is online to take it.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Rate card fetched successfully
 */
vehicleTypeRouter.get("/rate-card", asyncHandler(vehicleTypeController.getPublicRateCard));

vehicleTypeRouter.post("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(VehicleTypeValidator), asyncHandler(vehicleTypeController.create));

/**
 * @swagger
 * /vehicle-types:
 *   get:
 *     summary: List cab classes
 *     tags: [VehicleType]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Draft, Published, Trash]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: showAllRecords
 *         schema:
 *           type: boolean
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
 *         description: Cab classes fetched successfully
 */
vehicleTypeRouter.get("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(vehicleTypeController.getAll));

/**
 * @swagger
 * /vehicle-types/{id}:
 *   get:
 *     summary: Read one cab class
 *     tags: [VehicleType]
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
 *         description: Cab class fetched successfully
 *       404:
 *         description: Cab class not found
 */
vehicleTypeRouter.get("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(vehicleTypeController.getById));

/**
 * @swagger
 * /vehicle-types/{id}:
 *   put:
 *     summary: Update a cab class
 *     tags: [VehicleType]
 *     security:
 *       - bearerAuth: []
 *     description: Omitted fields are left unchanged. Editing the slug changes the key; renaming alone does not.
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
 *         description: Cab class updated successfully
 *       404:
 *         description: Cab class not found
 */
vehicleTypeRouter.put("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(UpdateVehicleTypeValidator), asyncHandler(vehicleTypeController.update));

/**
 * @swagger
 * /vehicle-types/{id}:
 *   delete:
 *     summary: Delete a cab class
 *     tags: [VehicleType]
 *     security:
 *       - bearerAuth: []
 *     description: Soft delete, and refused while any booking or cab still references the class.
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
 *         description: Cab class deleted successfully
 *       409:
 *         description: Still in use
 */
vehicleTypeRouter.delete("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(vehicleTypeController.delete));

export default vehicleTypeRouter;
