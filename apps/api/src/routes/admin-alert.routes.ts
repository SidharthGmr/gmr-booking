import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { AdminAlertController } from '../controllers/admin-alert.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../schemas/common.schema';
import { adminAlertListQuerySchema } from '../schemas/fleet.schema';

export const createAdminAlertRoutes = (): Router => {
  const router = Router();
  const controller = container.get<AdminAlertController>(TYPES.AdminAlertController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);

  router.use(authenticate, authorize(UserRole.ADMIN));

  /**
   * @openapi
   * /admin-alerts:
   *   get:
   *     tags: [Fleet]
   *     summary: "[Admin] Recent alerts and unread count (polled by the bell)"
   *     parameters:
   *       - { in: query, name: unreadOnly, schema: { type: boolean } }
   *       - { in: query, name: limit, schema: { type: integer, default: 20, maximum: 50 } }
   *     responses:
   *       200: { description: "{ items, unreadCount }" }
   */
  router.get('/', validate({ query: adminAlertListQuerySchema }), controller.list);

  /**
   * @openapi
   * /admin-alerts/read-all:
   *   patch:
   *     tags: [Fleet]
   *     summary: "[Admin] Mark every alert as read"
   *     responses:
   *       200: { description: Count marked }
   */
  router.patch('/read-all', controller.markAllRead);

  /**
   * @openapi
   * /admin-alerts/{id}/read:
   *   patch:
   *     tags: [Fleet]
   *     summary: "[Admin] Mark one alert as read"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Alert }
   */
  router.patch('/:id/read', validate({ params: idParamSchema }), controller.markRead);

  return router;
};
