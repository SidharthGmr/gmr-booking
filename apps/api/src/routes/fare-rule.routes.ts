import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { FareRuleController } from '../controllers/fare-rule.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../schemas/common.schema';
import {
  createFareRuleSchema,
  fareEstimateSchema,
  fareRuleListQuerySchema,
  updateFareRuleSchema,
} from '../schemas/fare.schema';

export const createFareRuleRoutes = (): Router => {
  const router = Router();
  const controller = container.get<FareRuleController>(TYPES.FareRuleController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);
  const adminOnly = authorize(UserRole.ADMIN);

  router.use(authenticate);

  /**
   * @openapi
   * /fare-rules/active:
   *   get:
   *     tags: [Fares]
   *     summary: Currently active pricing
   *     responses:
   *       200: { description: Active fare rule, content: { application/json: { schema: { $ref: '#/components/schemas/FareRule' } } } }
   */
  router.get('/active', controller.getActive);

  /**
   * @openapi
   * /fare-rules/estimate:
   *   post:
   *     tags: [Fares]
   *     summary: Estimate distance (Haversine), duration and fare
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/FareEstimateRequest' }
   *     responses:
   *       200: { description: Estimate, content: { application/json: { schema: { $ref: '#/components/schemas/FareEstimate' } } } }
   */
  router.post('/estimate', validate({ body: fareEstimateSchema }), controller.estimate);

  /**
   * @openapi
   * /fare-rules:
   *   get:
   *     tags: [Fares]
   *     summary: "[Admin] List fare rules"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *     responses:
   *       200: { description: Paginated fare rules }
   *   post:
   *     tags: [Fares]
   *     summary: "[Admin] Create a fare rule"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/CreateFareRuleDto' }
   *     responses:
   *       201: { description: Created }
   */
  router.get('/', adminOnly, validate({ query: fareRuleListQuerySchema }), controller.list);
  router.post('/', adminOnly, validate({ body: createFareRuleSchema }), controller.create);

  /**
   * @openapi
   * /fare-rules/{id}:
   *   get:
   *     tags: [Fares]
   *     summary: "[Admin] Get fare rule"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Fare rule }
   *   patch:
   *     tags: [Fares]
   *     summary: "[Admin] Update fare rule (existing bookings keep their fare snapshot)"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/CreateFareRuleDto' }
   *     responses:
   *       200: { description: Updated }
   *   delete:
   *     tags: [Fares]
   *     summary: "[Admin] Delete an inactive fare rule"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Deleted }
   */
  router.get('/:id', adminOnly, validate({ params: idParamSchema }), controller.getById);
  router.patch(
    '/:id',
    adminOnly,
    validate({ params: idParamSchema, body: updateFareRuleSchema }),
    controller.update,
  );
  router.delete('/:id', adminOnly, validate({ params: idParamSchema }), controller.remove);

  /**
   * @openapi
   * /fare-rules/{id}/activate:
   *   patch:
   *     tags: [Fares]
   *     summary: "[Admin] Make this the active fare rule"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Activated }
   */
  router.patch('/:id/activate', adminOnly, validate({ params: idParamSchema }), controller.activate);

  return router;
};
