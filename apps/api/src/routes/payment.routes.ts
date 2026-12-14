import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { PaymentController } from '../controllers/payment.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../schemas/common.schema';
import { paymentListQuerySchema, updatePaymentStatusSchema } from '../schemas/payment.schema';

export const createPaymentRoutes = (): Router => {
  const router = Router();
  const controller = container.get<PaymentController>(TYPES.PaymentController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);

  router.use(authenticate);

  /**
   * @openapi
   * /payments/mine:
   *   get:
   *     tags: [Payments]
   *     summary: "[Customer/Driver] Payment history for my rides"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - { in: query, name: status, schema: { type: string, enum: [PENDING, PAID, FAILED, REFUNDED] } }
   *     responses:
   *       200: { description: Paginated payments }
   */
  router.get(
    '/mine',
    authorize(UserRole.CUSTOMER, UserRole.DRIVER),
    validate({ query: paymentListQuerySchema }),
    controller.listMine,
  );

  /**
   * @openapi
   * /payments:
   *   get:
   *     tags: [Payments]
   *     summary: "[Admin] All payments"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *       - { in: query, name: status, schema: { type: string, enum: [PENDING, PAID, FAILED, REFUNDED] } }
   *       - { in: query, name: method, schema: { type: string, enum: [CASH, ONLINE] } }
   *     responses:
   *       200: { description: Paginated payments }
   */
  router.get('/', authorize(UserRole.ADMIN), validate({ query: paymentListQuerySchema }), controller.listAll);

  /**
   * @openapi
   * /payments/{id}/status:
   *   patch:
   *     tags: [Payments]
   *     summary: "[Driver/Admin] Update payment status (drivers: mark cash collected)"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [status]
   *             properties:
   *               status: { type: string, enum: [PENDING, PAID, FAILED, REFUNDED] }
   *               transactionRef: { type: string }
   *     responses:
   *       200: { description: Updated payment }
   */
  router.patch(
    '/:id/status',
    authorize(UserRole.DRIVER, UserRole.ADMIN),
    validate({ params: idParamSchema, body: updatePaymentStatusSchema }),
    controller.updateStatus,
  );

  return router;
};
