import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { UserController } from '../controllers/user.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../schemas/common.schema';
import {
  updateProfileSchema,
  updateUserStatusSchema,
  userListQuerySchema,
} from '../schemas/user.schema';

export const createUserRoutes = (): Router => {
  const router = Router();
  const controller = container.get<UserController>(TYPES.UserController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);

  router.use(authenticate);

  /**
   * @openapi
   * /users/me:
   *   get:
   *     tags: [Users]
   *     summary: Get own profile
   *     responses:
   *       200: { description: Profile, content: { application/json: { schema: { $ref: '#/components/schemas/User' } } } }
   *   patch:
   *     tags: [Users]
   *     summary: Update own name / phone
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/UpdateProfileDto' }
   *     responses:
   *       200: { description: Updated profile }
   */
  router.get('/me', controller.getProfile);
  router.patch('/me', validate({ body: updateProfileSchema }), controller.updateProfile);

  /**
   * @openapi
   * /users:
   *   get:
   *     tags: [Users]
   *     summary: "[Admin] List users"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *       - { in: query, name: role, schema: { type: string, enum: [CUSTOMER, DRIVER, ADMIN] } }
   *       - { in: query, name: status, schema: { type: string, enum: [ACTIVE, BLOCKED] } }
   *     responses:
   *       200: { description: Paginated users }
   */
  router.get('/', authorize(UserRole.ADMIN), validate({ query: userListQuerySchema }), controller.list);

  /**
   * @openapi
   * /users/{id}:
   *   get:
   *     tags: [Users]
   *     summary: "[Admin] Get user by id"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: User }
   *       404: { $ref: '#/components/responses/NotFound' }
   */
  router.get('/:id', authorize(UserRole.ADMIN), validate({ params: idParamSchema }), controller.getById);

  /**
   * @openapi
   * /users/{id}/status:
   *   patch:
   *     tags: [Users]
   *     summary: "[Admin] Block or reactivate an account"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { type: object, required: [status], properties: { status: { type: string, enum: [ACTIVE, BLOCKED] } } }
   *     responses:
   *       200: { description: Updated user }
   */
  router.patch(
    '/:id/status',
    authorize(UserRole.ADMIN),
    validate({ params: idParamSchema, body: updateUserStatusSchema }),
    controller.updateStatus,
  );

  return router;
};
