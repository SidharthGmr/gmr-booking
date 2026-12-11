import { CreateReviewValidator } from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { ReviewController } from "../controllers/review.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const reviewRouter = Router();
const reviewController = container.get<ReviewController>(TYPES.ReviewController);

const BOOKING_ADMIN_ROLES = [Role.SUPER_ADMIN, Role.ADMIN];
const CUSTOMER_ROLES = [Role.CUSTOMER, Role.USER, Role.SUPER_ADMIN, Role.ADMIN];
// A driver's rating is shown to the rider who was assigned them, so reading it is open to
// every signed-in role.
const RATING_READ_ROLES = [Role.SUPER_ADMIN, Role.ADMIN, Role.DRIVER, Role.CUSTOMER, Role.USER, Role.EDITOR];

/**
 * @swagger
 * tags:
 *   - name: Review
 *     description: Ratings riders leave for drivers
 */

/**
 * @swagger
 * /reviews:
 *   post:
 *     summary: Rate a completed ride
 *     tags: [Review]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       One review per ride, written only by the customer who took it, and only once the ride is
 *       complete. The driver is read off the booking, never taken from the request - otherwise
 *       anyone could rate a driver they never met. The driver's average is recomputed in the same
 *       transaction, so it is always the real figure rather than a running tally that can drift.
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
 *             required: [bookingId, rating]
 *             properties:
 *               bookingId: { type: integer }
 *               rating: { type: integer, minimum: 1, maximum: 5 }
 *               comment: { type: string }
 *     responses:
 *       201:
 *         description: Rating recorded
 *       409:
 *         description: Already rated, or the ride is not complete
 */
reviewRouter.post("/", authenticateToken, authorization(CUSTOMER_ROLES), validate(CreateReviewValidator), asyncHandler(reviewController.create));

/**
 * @swagger
 * /reviews:
 *   get:
 *     summary: All reviews
 *     tags: [Review]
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
reviewRouter.get("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(reviewController.getAll));

/**
 * @swagger
 * /reviews/driver/{driverId}:
 *   get:
 *     summary: One driver's reviews
 *     tags: [Review]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: path
 *         name: driverId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Reviews fetched successfully
 */
reviewRouter.get("/driver/:driverId", authenticateToken, authorization(RATING_READ_ROLES), asyncHandler(reviewController.getForDriver));

/**
 * @swagger
 * /reviews/driver/{driverId}/summary:
 *   get:
 *     summary: A driver's average and star breakdown
 *     tags: [Review]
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
 *         name: driverId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Driver rating fetched successfully
 */
reviewRouter.get("/driver/:driverId/summary", authenticateToken, authorization(RATING_READ_ROLES), asyncHandler(reviewController.getDriverSummary));

export default reviewRouter;
