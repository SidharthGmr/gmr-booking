import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { ReportController } from "../controllers/report.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";

const reportRouter = Router();
const reportController = container.get<ReportController>(TYPES.ReportController);

const BOOKING_ADMIN_ROLES = [Role.SUPER_ADMIN, Role.ADMIN];

/**
 * @swagger
 * tags:
 *   - name: Report
 *     description: Dashboards and operating figures
 */

/**
 * @swagger
 * /reports/dashboard:
 *   get:
 *     summary: The admin dashboard
 *     tags: [Report]
 *     security:
 *       - bearerAuth: []
 *     description: Today's rides and takings, what is open right now, fleet and driver counts, and a fortnight of activity.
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
reportRouter.get("/dashboard", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(reportController.getAdminDashboard));

/**
 * @swagger
 * /reports:
 *   get:
 *     summary: Rides, revenue and performance over a period
 *     tags: [Report]
 *     security:
 *       - bearerAuth: []
 *     description: Revenue counts completed rides only - a cancelled ride earns nothing, however far it got.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Report fetched successfully
 */
reportRouter.get("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(reportController.getAdminReport));

export default reportRouter;
