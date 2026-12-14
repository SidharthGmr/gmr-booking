import { UserRole } from '@taxi/shared';
import { Router } from 'express';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { FleetController } from '../controllers/fleet.controller';
import { AuthMiddleware, authorize } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../schemas/common.schema';
import {
  createFleetBookingSchema,
  createFleetCarSchema,
  createFleetDriverSchema,
  fleetAvailabilityQuerySchema,
  fleetBookingListQuerySchema,
  fleetCarListQuerySchema,
  fleetDriverListQuerySchema,
  updateFleetBookingSchema,
  updateFleetBookingStatusSchema,
  updateFleetCarSchema,
  updateFleetDriverSchema,
  updateFleetReturnStateSchema,
} from '../schemas/fleet.schema';

/** Own fleet: every endpoint is admin-only. */
export const createFleetRoutes = (): Router => {
  const router = Router();
  const controller = container.get<FleetController>(TYPES.FleetController);
  const { authenticate } = container.get<AuthMiddleware>(TYPES.AuthMiddleware);

  // Agents see and manage only their own sub-fleet; admins see everything.
  router.use(authenticate, authorize(UserRole.ADMIN, UserRole.AGENT));

  const byId = validate({ params: idParamSchema });

  /**
   * @openapi
   * /fleet/drivers:
   *   get:
   *     tags: [Fleet]
   *     summary: "[Admin] List own-fleet drivers"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *       - { in: query, name: isActive, schema: { type: boolean } }
   *     responses:
   *       200: { description: Paginated fleet drivers }
   *   post:
   *     tags: [Fleet]
   *     summary: "[Admin] Add a fleet driver (no login account)"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [name, phone, licenseNumber]
   *             properties:
   *               name: { type: string }
   *               phone: { type: string, example: '+919812345678' }
   *               licenseNumber: { type: string }
   *               licenseExpiry: { type: string, format: date, nullable: true }
   *               isActive: { type: boolean }
   *               notes: { type: string, nullable: true }
   *     responses:
   *       201: { description: Created }
   */
  router.get('/drivers', validate({ query: fleetDriverListQuerySchema }), controller.listDrivers);
  router.post('/drivers', validate({ body: createFleetDriverSchema }), controller.createDriver);

  /**
   * @openapi
   * /fleet/drivers/{id}:
   *   get:
   *     tags: [Fleet]
   *     summary: "[Admin] Get a fleet driver"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Fleet driver }
   *   patch:
   *     tags: [Fleet]
   *     summary: "[Admin] Update a fleet driver (deactivating needs no upcoming bookings)"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Updated }
   *   delete:
   *     tags: [Fleet]
   *     summary: "[Admin] Delete a fleet driver with no booking history"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Deleted }
   */
  router.get('/drivers/:id', byId, controller.getDriver);
  router.patch(
    '/drivers/:id',
    validate({ params: idParamSchema, body: updateFleetDriverSchema }),
    controller.updateDriver,
  );
  router.delete('/drivers/:id', byId, controller.removeDriver);

  /**
   * @openapi
   * /fleet/cars:
   *   get:
   *     tags: [Fleet]
   *     summary: "[Admin] List own-fleet cars"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *       - { in: query, name: isActive, schema: { type: boolean } }
   *       - { in: query, name: type, schema: { type: string, enum: [MINI, SEDAN, SUV] } }
   *     responses:
   *       200: { description: Paginated fleet cars }
   *   post:
   *     tags: [Fleet]
   *     summary: "[Admin] Add a fleet car"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [make, model, year, color, plateNumber, type, seats]
   *             properties:
   *               make: { type: string }
   *               model: { type: string }
   *               year: { type: integer }
   *               color: { type: string }
   *               plateNumber: { type: string }
   *               type: { type: string, enum: [MINI, SEDAN, SUV] }
   *               seats: { type: integer }
   *               isActive: { type: boolean }
   *               defaultDriverId: { type: string, format: uuid, nullable: true }
   *     responses:
   *       201: { description: Created }
   */
  router.get('/cars', validate({ query: fleetCarListQuerySchema }), controller.listCars);
  router.post('/cars', validate({ body: createFleetCarSchema }), controller.createCar);

  /**
   * @openapi
   * /fleet/cars/{id}:
   *   get:
   *     tags: [Fleet]
   *     summary: "[Admin] Get a fleet car"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Fleet car }
   *   patch:
   *     tags: [Fleet]
   *     summary: "[Admin] Update a fleet car (deactivating needs no upcoming bookings)"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Updated }
   *   delete:
   *     tags: [Fleet]
   *     summary: "[Admin] Delete a fleet car with no booking history"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Deleted }
   */
  router.get('/cars/:id', byId, controller.getCar);
  router.patch(
    '/cars/:id',
    validate({ params: idParamSchema, body: updateFleetCarSchema }),
    controller.updateCar,
  );
  router.delete('/cars/:id', byId, controller.removeCar);

  /**
   * @openapi
   * /fleet/availability:
   *   get:
   *     tags: [Fleet]
   *     summary: "[Admin] Day schedule: every car with its bookings on a date"
   *     parameters:
   *       - { in: query, name: date, schema: { type: string, format: date }, description: 'Defaults to today (IST)' }
   *     responses:
   *       200: { description: Cars with their bookings for the day }
   */
  router.get(
    '/availability',
    validate({ query: fleetAvailabilityQuerySchema }),
    controller.availability,
  );

  /**
   * @openapi
   * /fleet/bookings:
   *   get:
   *     tags: [Fleet]
   *     summary: "[Admin] List fleet rentals"
   *     parameters:
   *       - $ref: '#/components/parameters/page'
   *       - $ref: '#/components/parameters/limit'
   *       - $ref: '#/components/parameters/search'
   *       - { in: query, name: date, schema: { type: string, format: date } }
   *       - { in: query, name: status, schema: { type: string, enum: [CONFIRMED, ONGOING, COMPLETED, CANCELLED] } }
   *       - { in: query, name: type, schema: { type: string, enum: [FULL_DAY, TIME_SLOT] } }
   *       - { in: query, name: carId, schema: { type: string, format: uuid } }
   *       - { in: query, name: driverId, schema: { type: string, format: uuid } }
   *     responses:
   *       200: { description: Paginated fleet bookings }
   *   post:
   *     tags: [Fleet]
   *     summary: "[Admin] Book a fleet car for today or tomorrow (full day or time slot)"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [carId, customerName, customerPhone, from, to, bookingDate, type, price]
   *             properties:
   *               carId: { type: string, format: uuid }
   *               driverId: { type: string, format: uuid, nullable: true, description: "Defaults to the car's default driver" }
   *               customerName: { type: string }
   *               customerPhone: { type: string }
   *               from: { type: object, properties: { address: { type: string }, latitude: { type: number }, longitude: { type: number } } }
   *               to: { type: object, properties: { address: { type: string }, latitude: { type: number }, longitude: { type: number } } }
   *               bookingDate: { type: string, format: date, description: 'Today or tomorrow (IST)' }
   *               type: { type: string, enum: [FULL_DAY, TIME_SLOT] }
   *               startTime: { type: string, example: '10:00', description: 'HH:mm, TIME_SLOT only' }
   *               endTime: { type: string, example: '14:00', description: 'HH:mm, TIME_SLOT only' }
   *               price: { type: number }
   *               notes: { type: string }
   *     responses:
   *       201: { description: Booking confirmed }
   *       400: { description: Date not today/tomorrow, or invalid times }
   *       409: { description: Car or driver already booked at that time }
   */
  router.get('/bookings', validate({ query: fleetBookingListQuerySchema }), controller.listBookings);
  router.post('/bookings', validate({ body: createFleetBookingSchema }), controller.createBooking);

  /**
   * @openapi
   * /fleet/bookings/{id}:
   *   get:
   *     tags: [Fleet]
   *     summary: "[Admin] Get a fleet booking"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Fleet booking }
   *   patch:
   *     tags: [Fleet]
   *     summary: "[Admin] Edit a confirmed fleet booking (re-checks date rules and conflicts)"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Updated }
   */
  router.get('/bookings/:id', byId, controller.getBooking);
  router.patch(
    '/bookings/:id',
    validate({ params: idParamSchema, body: updateFleetBookingSchema }),
    controller.updateBooking,
  );

  /**
   * @openapi
   * /fleet/bookings/{id}/status:
   *   patch:
   *     tags: [Fleet]
   *     summary: "[Admin] Start, complete or cancel a fleet booking"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [status]
   *             properties:
   *               status: { type: string, enum: [ONGOING, COMPLETED, CANCELLED] }
   *               reason: { type: string }
   *     responses:
   *       200: { description: Updated }
   */
  router.patch(
    '/bookings/:id/status',
    validate({ params: idParamSchema, body: updateFleetBookingStatusSchema }),
    controller.updateBookingStatus,
  );

  /**
   * @openapi
   * /fleet/bookings/{id}/return-state:
   *   patch:
   *     tags: [Fleet]
   *     summary: "[Admin] Mark a car that was returning empty as back at base"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { type: object, required: [state], properties: { state: { type: string, enum: [BACK_AT_BASE] } } }
   *     responses:
   *       200: { description: Updated }
   */
  router.patch(
    '/bookings/:id/return-state',
    validate({ params: idParamSchema, body: updateFleetReturnStateSchema }),
    controller.updateReturnState,
  );

  /**
   * @openapi
   * /fleet/bookings/{id}/regenerate-link:
   *   post:
   *     tags: [Fleet]
   *     summary: "[Admin] Issue a new driver trip link (the old one stops working)"
   *     parameters: [{ $ref: '#/components/parameters/id' }]
   *     responses:
   *       200: { description: Booking with the new driverLink }
   */
  router.post('/bookings/:id/regenerate-link', byId, controller.regenerateLink);

  return router;
};
