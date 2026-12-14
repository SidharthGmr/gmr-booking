import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { DashboardController } from '../controllers/dashboard.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { dashboardQuerySchema } from '../schemas/dashboard.schema';

export const createDashboardRoutes = (): Router => {
  const router = Router();
  const controller = container.get<DashboardController>(TYPES.DashboardController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);

  /**
   * @openapi
   * /dashboard/stats:
   *   get:
   *     tags: [Dashboard]
   *     summary: "[Admin] Platform statistics, trends and recent activity"
   *     parameters:
   *       - { in: query, name: days, schema: { type: integer, default: 7, minimum: 1, maximum: 90 } }
   *     responses:
   *       200: { description: Dashboard stats }
   */
  router.get(
    '/stats',
    authenticate,
    authorize(UserRole.ADMIN),
    validate({ query: dashboardQuerySchema }),
    controller.getStats,
  );

  return router;
};
