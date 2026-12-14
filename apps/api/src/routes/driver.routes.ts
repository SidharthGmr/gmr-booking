import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { DriverController } from '../controllers/driver.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../schemas/common.schema';
import {
  driverListQuerySchema,
  updateAvailabilitySchema,
  updateDriverProfileSchema,
  verifyDriverSchema,
} from '../schemas/driver.schema';

export const createDriverRoutes = (): Router => {
  const router = Router();
  const controller = container.get<DriverController>(TYPES.DriverController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);
  const driverOnly = authorize(UserRole.DRIVER);
  const adminOnly = authorize(UserRole.ADMIN);

  router.use(authenticate);

  /**
   * @openapi
   * /drivers/me:
   *   get:
   *     tags: [Drivers]
   *     summary: "[Driver] Own driver profile, availability and vehicles"
   *     responses:
   *       200: { description: Driver, content: { application/json: { schema: { $ref: '#/components/schemas/Driver' } } } }
   *   patch:
   *     tags: [Drivers]
   *     summary: "[Driver] Update licence details (a new licence resets verification)"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               licenseNumber: { type: string }
   *               licenseExpiry: { type: string, format: date, nullable: true }
   *     responses:
   *       200: { description: Updated driver }
   */
  router.get('/me', driverOnly, controller.getMyProfile);
  router.patch('/me', driverOnly, validate({ body: updateDriverProfileSchema }), controller.updateMyProfile);

  /**
   * @openapi
   * /drivers/me/availability:
   *   patch:
   *     tags: [Drivers]
   *     summary: "[Driver] Go online / offline"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { type: object, required: [status], properties: { status: { type: string, enum: [ONLINE, OFFLINE] } } }
   *     responses:
   *       200: { description: Updated driver }
   *       403: { description: Driver not verified }
   *       409: { description: Driver is on a trip }
   */
  router.patch(
    '/me/availability',
    driverOnly,
    validate({ body: updateAvailabilitySchema }),
    controller.updateAvailability,
  );

  /**
   * @openapi
   * /drivers/me/stats:
   *   get:
   *     tags: [Drivers]
   *     summary: "[Driver] Rides, earnings and rating summary"
   *     responses:
   *       200: { description: Driver stats }
   */
  router.get('/me/stats', driverOnly, controller.getMyStats);

  /**
   * @openapi
   * /drivers:
   *   get:
   *     tags: [Drivers]
   *     summary: "[Admin] List drivers"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *       - { in: query, name: verificationStatus, schema: { type: string, enum: [PENDING, VERIFIED, REJECTED] } }
   *       - { in: query, name: availability, schema: { type: string, enum: [ONLINE, OFFLINE, ON_TRIP] } }
   *     responses:
   *       200: { description: Paginated drivers }
   */
  router.get('/', adminOnly, validate({ query: driverListQuerySchema }), controller.list);

  /**
   * @openapi
   * /drivers/{id}:
   *   get:
   *     tags: [Drivers]
   *     summary: "[Admin] Driver details"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Driver }
   */
  router.get('/:id', adminOnly, validate({ params: idParamSchema }), controller.getById);

  /**
   * @openapi
   * /drivers/{id}/verification:
   *   patch:
   *     tags: [Drivers]
   *     summary: "[Admin] Verify or reject a driver"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [status]
   *             properties:
   *               status: { type: string, enum: [VERIFIED, REJECTED] }
   *               note: { type: string, description: Required when rejecting }
   *     responses:
   *       200: { description: Updated driver }
   */
  router.patch(
    '/:id/verification',
    adminOnly,
    validate({ params: idParamSchema, body: verifyDriverSchema }),
    controller.verify,
  );

  return router;
};
