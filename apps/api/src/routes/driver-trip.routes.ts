import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { DriverTripController } from '../controllers/driver-trip.controller';
import { tripLinkRateLimiter } from '../middlewares/rate-limit.middleware';
import { validate } from '../middlewares/validate.middleware';
import { driverTripActionSchema, tripTokenParamSchema } from '../schemas/fleet.schema';

/**
 * Public (no login): the secret token in the URL is the credential.
 * Rate-limited so tokens can't be guessed.
 */
export const createDriverTripRoutes = (): Router => {
  const router = Router();
  const controller = container.get<DriverTripController>(TYPES.DriverTripController);

  router.use(tripLinkRateLimiter);

  /**
   * @openapi
   * /trips/{token}:
   *   get:
   *     tags: [Fleet]
   *     summary: "[Driver link] Trip details for a fleet driver (no login)"
   *     security: []
   *     parameters:
   *       - { in: path, name: token, required: true, schema: { type: string } }
   *     responses:
   *       200: { description: Trip details and the next allowed step }
   *       404: { description: Unknown link }
   *       410: { description: Link expired or booking cancelled }
   */
  router.get('/:token', validate({ params: tripTokenParamSchema }), controller.getTrip);

  /**
   * @openapi
   * /trips/{token}/actions:
   *   post:
   *     tags: [Fleet]
   *     summary: "[Driver link] Report a trip step — DROPPED on a one-way trip alerts the admin"
   *     security: []
   *     parameters:
   *       - { in: path, name: token, required: true, schema: { type: string } }
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [action]
   *             properties:
   *               action: { type: string, enum: [START, DROPPED, REACHED_DESTINATION, COMPLETE, BACK_AT_BASE] }
   *     responses:
   *       200: { description: Updated trip }
   *       409: { description: Step not allowed now }
   */
  router.post(
    '/:token/actions',
    validate({ params: tripTokenParamSchema, body: driverTripActionSchema }),
    controller.action,
  );

  return router;
};
