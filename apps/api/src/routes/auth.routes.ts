import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { AuthController } from '../controllers/auth.controller';
import { AuthMiddleware } from '../middlewares/auth.middleware';
import { authRateLimiter } from '../middlewares/rate-limit.middleware';
import { validate } from '../middlewares/validate.middleware';
import { changePasswordSchema, loginSchema, registerSchema } from '../schemas/auth.schema';

export const createAuthRoutes = (): Router => {
  const router = Router();
  const controller = container.get<AuthController>(TYPES.AuthController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);

  /**
   * @openapi
   * /auth/register:
   *   post:
   *     tags: [Auth]
   *     summary: Register a customer or driver account
   *     security: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/RegisterDto' }
   *     responses:
   *       201: { description: Account created, content: { application/json: { schema: { $ref: '#/components/schemas/AuthResponse' } } } }
   *       400: { $ref: '#/components/responses/ValidationError' }
   *       409: { $ref: '#/components/responses/Conflict' }
   */
  router.post('/register', authRateLimiter, validate({ body: registerSchema }), controller.register);

  /**
   * @openapi
   * /auth/login:
   *   post:
   *     tags: [Auth]
   *     summary: Sign in and receive a JWT access token
   *     security: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/LoginDto' }
   *     responses:
   *       200: { description: Signed in, content: { application/json: { schema: { $ref: '#/components/schemas/AuthResponse' } } } }
   *       401: { $ref: '#/components/responses/Unauthorized' }
   */
  router.post('/login', authRateLimiter, validate({ body: loginSchema }), controller.login);

  /**
   * @openapi
   * /auth/me:
   *   get:
   *     tags: [Auth]
   *     summary: Current user (and driver profile for drivers)
   *     responses:
   *       200: { description: Current user }
   *       401: { $ref: '#/components/responses/Unauthorized' }
   */
  router.get('/me', authenticate, controller.me);

  /**
   * @openapi
   * /auth/change-password:
   *   patch:
   *     tags: [Auth]
   *     summary: Change own password
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [currentPassword, newPassword]
   *             properties:
   *               currentPassword: { type: string }
   *               newPassword: { type: string, minLength: 8 }
   *     responses:
   *       200: { description: Password updated }
   *       400: { $ref: '#/components/responses/ValidationError' }
   */
  router.patch(
    '/change-password',
    authenticate,
    validate({ body: changePasswordSchema }),
    controller.changePassword,
  );

  /**
   * @openapi
   * /auth/logout:
   *   post:
   *     tags: [Auth]
   *     summary: Sign out (client discards the token)
   *     responses:
   *       200: { description: Signed out }
   */
  router.post('/logout', authenticate, controller.logout);

  return router;
};
