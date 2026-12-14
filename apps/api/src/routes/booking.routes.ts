import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { BookingController } from '../controllers/booking.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  bookingListQuerySchema,
  cancelBookingSchema,
  createBookingSchema,
  updateBookingStatusSchema,
} from '../schemas/booking.schema';
import { idParamSchema } from '../schemas/common.schema';

export const createBookingRoutes = (): Router => {
  const router = Router();
  const controller = container.get<BookingController>(TYPES.BookingController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);
  const customerOnly = authorize(UserRole.CUSTOMER);
  const driverOnly = authorize(UserRole.DRIVER);

  router.use(authenticate);

  /**
   * @openapi
   * /bookings:
   *   post:
   *     tags: [Bookings]
   *     summary: "[Customer] Request a ride"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/CreateBookingDto' }
   *     responses:
   *       201: { description: Booking created, content: { application/json: { schema: { $ref: '#/components/schemas/Booking' } } } }
   *       409: { description: Customer already has an active ride }
   *   get:
   *     tags: [Bookings]
   *     summary: "[Admin] List all bookings"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *       - $ref: '#/components/parameters/bookingStatus'
   *       - { in: query, name: from, schema: { type: string, format: date } }
   *       - { in: query, name: to, schema: { type: string, format: date } }
   *     responses:
   *       200: { description: Paginated bookings }
   */
  router.post('/', customerOnly, validate({ body: createBookingSchema }), controller.create);
  router.get('/', authorize(UserRole.ADMIN), validate({ query: bookingListQuerySchema }), controller.listAll);

  /**
   * @openapi
   * /bookings/mine:
   *   get:
   *     tags: [Bookings]
   *     summary: "[Customer] Own booking history"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/bookingStatus'
   *     responses:
   *       200: { description: Paginated bookings }
   */
  router.get('/mine', customerOnly, validate({ query: bookingListQuerySchema }), controller.listMine);

  /**
   * @openapi
   * /bookings/active:
   *   get:
   *     tags: [Bookings]
   *     summary: "[Customer/Driver] Current in-progress ride, or null"
   *     responses:
   *       200: { description: Active booking or null }
   */
  router.get('/active', authorize(UserRole.CUSTOMER, UserRole.DRIVER), controller.getActive);

  /**
   * @openapi
   * /bookings/requests:
   *   get:
   *     tags: [Bookings]
   *     summary: "[Driver] Open ride requests (verified + online drivers only)"
   *     responses:
   *       200: { description: Ride requests }
   */
  router.get('/requests', driverOnly, controller.listOpenRequests);

  /**
   * @openapi
   * /bookings/driver:
   *   get:
   *     tags: [Bookings]
   *     summary: "[Driver] Rides assigned to me (history)"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/bookingStatus'
   *     responses:
   *       200: { description: Paginated bookings }
   */
  router.get('/driver', driverOnly, validate({ query: bookingListQuerySchema }), controller.listForDriver);

  /**
   * @openapi
   * /bookings/{id}:
   *   get:
   *     tags: [Bookings]
   *     summary: Booking details (owner, assigned driver or admin)
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Booking, content: { application/json: { schema: { $ref: '#/components/schemas/Booking' } } } }
   *       404: { $ref: '#/components/responses/NotFound' }
   */
  router.get('/:id', validate({ params: idParamSchema }), controller.getById);

  /**
   * @openapi
   * /bookings/{id}/cancel:
   *   patch:
   *     tags: [Bookings]
   *     summary: "[Customer/Admin] Cancel a ride"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     requestBody:
   *       content:
   *         application/json:
   *           schema: { type: object, properties: { reason: { type: string } } }
   *     responses:
   *       200: { description: Cancelled booking }
   */
  router.patch(
    '/:id/cancel',
    authorize(UserRole.CUSTOMER, UserRole.ADMIN),
    validate({ params: idParamSchema, body: cancelBookingSchema }),
    controller.cancel,
  );

  /**
   * @openapi
   * /bookings/{id}/accept:
   *   patch:
   *     tags: [Bookings]
   *     summary: "[Driver] Accept a request — first driver to accept is assigned"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Accepted booking }
   *       409: { description: Already taken by another driver }
   */
  router.patch('/:id/accept', driverOnly, validate({ params: idParamSchema }), controller.accept);

  /**
   * @openapi
   * /bookings/{id}/reject:
   *   patch:
   *     tags: [Bookings]
   *     summary: "[Driver] Decline a request (hides it from my queue)"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Declined }
   */
  router.patch('/:id/reject', driverOnly, validate({ params: idParamSchema }), controller.reject);

  /**
   * @openapi
   * /bookings/{id}/status:
   *   patch:
   *     tags: [Bookings]
   *     summary: "[Driver] Advance ride: ARRIVED → STARTED → COMPLETED"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { type: object, required: [status], properties: { status: { type: string, enum: [ARRIVED, STARTED, COMPLETED] }, otp: { type: string, description: "4-digit start code from the rider; required for STARTED" } } }
   *     responses:
   *       200: { description: Updated booking }
   *       409: { description: Invalid transition }
   */
  router.patch(
    '/:id/status',
    driverOnly,
    validate({ params: idParamSchema, body: updateBookingStatusSchema }),
    controller.updateStatus,
  );

  return router;
};
