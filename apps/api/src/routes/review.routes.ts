import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { ReviewController } from '../controllers/review.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { createReviewSchema, reviewListQuerySchema } from '../schemas/review.schema';

export const createReviewRoutes = (): Router => {
  const router = Router();
  const controller = container.get<ReviewController>(TYPES.ReviewController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);

  router.use(authenticate);

  /**
   * @openapi
   * /reviews:
   *   post:
   *     tags: [Reviews]
   *     summary: "[Customer] Rate the driver of a completed ride"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/CreateReviewDto' }
   *     responses:
   *       201: { description: Review created }
   *       409: { description: Ride not completed or already rated }
   *   get:
   *     tags: [Reviews]
   *     summary: "[Admin] All ratings and feedback"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *       - { in: query, name: rating, schema: { type: integer, minimum: 1, maximum: 5 } }
   *       - { in: query, name: driverId, schema: { type: string, format: uuid } }
   *     responses:
   *       200: { description: Paginated reviews }
   */
  router.post('/', authorize(UserRole.CUSTOMER), validate({ body: createReviewSchema }), controller.create);
  router.get('/', authorize(UserRole.ADMIN), validate({ query: reviewListQuerySchema }), controller.listAll);

  /**
   * @openapi
   * /reviews/mine:
   *   get:
   *     tags: [Reviews]
   *     summary: "[Driver] Ratings and feedback I received"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - { in: query, name: rating, schema: { type: integer, minimum: 1, maximum: 5 } }
   *     responses:
   *       200: { description: Paginated reviews }
   */
  router.get('/mine', authorize(UserRole.DRIVER), validate({ query: reviewListQuerySchema }), controller.listMine);

  /**
   * @openapi
   * /reviews/mine/summary:
   *   get:
   *     tags: [Reviews]
   *     summary: "[Driver] Average rating and star distribution"
   *     responses:
   *       200: { description: Rating summary }
   */
  router.get('/mine/summary', authorize(UserRole.DRIVER), controller.mySummary);

  return router;
};
