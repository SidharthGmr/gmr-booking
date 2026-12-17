import { ConfirmCashPaymentValidator } from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { PaymentController } from "../controllers/payment.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const paymentRouter = Router();
const paymentController = container.get<PaymentController>(TYPES.PaymentController);

const BOOKING_ADMIN_ROLES = [Role.SUPER_ADMIN, Role.ADMIN];
// Reading one booking's payment is open to its rider and its driver too; the service
// checks which of the three the caller is and refuses a stranger.
const PAYMENT_READ_ROLES = [Role.SUPER_ADMIN, Role.ADMIN, Role.DRIVER, Role.CUSTOMER, Role.USER];

/**
 * @swagger
 * tags:
 *   - name: Payment
 *     description: The cash ledger
 */

/**
 * @swagger
 * /payments:
 *   get:
 *     summary: Payments
 *     tags: [Payment]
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
 *         schema: { type: string, enum: [UNPAID, PARTIALLY_PAID, PAID, REFUNDED] }
 *       - in: query
 *         name: driverId
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Payments fetched successfully
 */
paymentRouter.get("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(paymentController.getAll));

/**
 * @swagger
 * /payments/summary:
 *   get:
 *     summary: Collected, outstanding and today's takings
 *     tags: [Payment]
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
 *         description: Payment summary fetched successfully
 */
paymentRouter.get("/summary", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(paymentController.getSummary));

/**
 * @swagger
 * /payments/{bookingId}:
 *   get:
 *     summary: One booking's payment
 *     tags: [Payment]
 *     security:
 *       - bearerAuth: []
 *     description: Readable by the ride's customer, its driver, or an administrator. Anyone else is refused.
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
 *         description: Payment fetched successfully
 */
paymentRouter.get("/:bookingId", authenticateToken, authorization(PAYMENT_READ_ROLES), asyncHandler(paymentController.getForBooking));

/**
 * @swagger
 * /payments/{bookingId}/confirm-cash:
 *   post:
 *     summary: Record cash collected
 *     tags: [Payment]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       The back-office form. An administrator may correct the amount; a driver using the portal
 *       endpoint may not. Either way the ride must be complete and unpaid.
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
paymentRouter.post(
  "/:bookingId/confirm-cash",
  authenticateToken,
  authorization(BOOKING_ADMIN_ROLES),
  validate(ConfirmCashPaymentValidator),
  asyncHandler(paymentController.confirmCash)
);

export default paymentRouter;
