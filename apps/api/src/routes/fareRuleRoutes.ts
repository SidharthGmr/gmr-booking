import { CreateFareRuleValidator, UpdateFareRuleValidator } from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { FareRuleController } from "../controllers/fare-rule.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const fareRuleRouter = Router();
const fareRuleController = container.get<FareRuleController>(TYPES.FareRuleController);

// Pricing is a SUPER_ADMIN and ADMIN matter. An editor who can write a blog post has no
// business changing what a mile costs.
const PRICING_ROLES = [Role.SUPER_ADMIN, Role.ADMIN];

/**
 * @swagger
 * tags:
 *   - name: Fare rule
 *     description: What a trip costs
 */

/**
 * @swagger
 * /fare-rules:
 *   get:
 *     summary: Fare rules
 *     tags: [Fare rule]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       A rule with a cab class set prices that class; one without is the fallback for every class
 *       that has none of its own. Editing a rule never changes an existing booking - each booking
 *       keeps the figures it was quoted.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: query
 *         name: vehicleTypeId
 *         schema: { type: integer }
 *       - in: query
 *         name: isActive
 *         schema: { type: boolean }
 *     responses:
 *       200:
 *         description: Fare rules fetched successfully
 */
fareRuleRouter.get("/", authenticateToken, authorization(PRICING_ROLES), asyncHandler(fareRuleController.getAll));

/**
 * @swagger
 * /fare-rules/{id}:
 *   get:
 *     summary: One fare rule
 *     tags: [Fare rule]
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
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Fare rule fetched successfully
 */
fareRuleRouter.get("/:id", authenticateToken, authorization(PRICING_ROLES), asyncHandler(fareRuleController.getById));

/**
 * @swagger
 * /fare-rules:
 *   post:
 *     summary: Add a fare rule
 *     tags: [Fare rule]
 *     security:
 *       - bearerAuth: []
 *     description: Activating a rule stands down the other live rules for the same scope, so pricing has one answer.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       201:
 *         description: Fare rule created successfully
 */
fareRuleRouter.post("/", authenticateToken, authorization(PRICING_ROLES), validate(CreateFareRuleValidator), asyncHandler(fareRuleController.create));

/**
 * @swagger
 * /fare-rules/{id}:
 *   put:
 *     summary: Update a fare rule
 *     tags: [Fare rule]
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
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Fare rule updated successfully
 */
fareRuleRouter.put("/:id", authenticateToken, authorization(PRICING_ROLES), validate(UpdateFareRuleValidator), asyncHandler(fareRuleController.update));

/**
 * @swagger
 * /fare-rules/{id}:
 *   delete:
 *     summary: Remove a fare rule
 *     tags: [Fare rule]
 *     security:
 *       - bearerAuth: []
 *     description: Safe even for a rule that has priced bookings - those bookings hold their own copy of the numbers.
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
 *         description: Fare rule deleted successfully
 */
fareRuleRouter.delete("/:id", authenticateToken, authorization(PRICING_ROLES), asyncHandler(fareRuleController.delete));

export default fareRuleRouter;
