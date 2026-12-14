import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { VehicleController } from '../controllers/vehicle.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../schemas/common.schema';
import {
  createVehicleSchema,
  updateVehicleSchema,
  vehicleListQuerySchema,
} from '../schemas/vehicle.schema';

export const createVehicleRoutes = (): Router => {
  const router = Router();
  const controller = container.get<VehicleController>(TYPES.VehicleController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);

  router.use(authenticate);

  /**
   * @openapi
   * /vehicles/mine:
   *   get:
   *     tags: [Vehicles]
   *     summary: "[Driver] List own vehicles"
   *     responses:
   *       200: { description: Vehicles, content: { application/json: { schema: { type: array, items: { $ref: '#/components/schemas/Vehicle' } } } } }
   */
  router.get('/mine', authorize(UserRole.DRIVER), controller.listMine);

  /**
   * @openapi
   * /vehicles:
   *   get:
   *     tags: [Vehicles]
   *     summary: "[Admin] List all vehicles"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *       - { in: query, name: type, schema: { type: string, enum: [MINI, SEDAN, SUV] } }
   *       - { in: query, name: isActive, schema: { type: boolean } }
   *     responses:
   *       200: { description: Paginated vehicles }
   *   post:
   *     tags: [Vehicles]
   *     summary: "[Driver] Register a vehicle (first one becomes active)"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/CreateVehicleDto' }
   *     responses:
   *       201: { description: Vehicle created }
   *       409: { $ref: '#/components/responses/Conflict' }
   */
  router.get('/', authorize(UserRole.ADMIN), validate({ query: vehicleListQuerySchema }), controller.list);
  router.post('/', authorize(UserRole.DRIVER), validate({ body: createVehicleSchema }), controller.create);

  /**
   * @openapi
   * /vehicles/{id}:
   *   patch:
   *     tags: [Vehicles]
   *     summary: "[Driver/Admin] Update vehicle details"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/CreateVehicleDto' }
   *     responses:
   *       200: { description: Updated vehicle }
   *   delete:
   *     tags: [Vehicles]
   *     summary: "[Driver/Admin] Remove a vehicle"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Removed }
   */
  router.patch(
    '/:id',
    authorize(UserRole.DRIVER, UserRole.ADMIN),
    validate({ params: idParamSchema, body: updateVehicleSchema }),
    controller.update,
  );
  router.delete(
    '/:id',
    authorize(UserRole.DRIVER, UserRole.ADMIN),
    validate({ params: idParamSchema }),
    controller.remove,
  );

  /**
   * @openapi
   * /vehicles/{id}/activate:
   *   patch:
   *     tags: [Vehicles]
   *     summary: "[Driver] Set as the active vehicle used for rides"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Activated vehicle }
   */
  router.patch(
    '/:id/activate',
    authorize(UserRole.DRIVER),
    validate({ params: idParamSchema }),
    controller.activate,
  );

  return router;
};
