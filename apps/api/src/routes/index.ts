import { Router } from 'express';
import { createAuthRoutes } from './auth.routes';
import { createBookingRoutes } from './booking.routes';
import { createDashboardRoutes } from './dashboard.routes';
import { createDriverRoutes } from './driver.routes';
import { createFareRuleRoutes } from './fare-rule.routes';
import { createFleetRoutes } from './fleet.routes';
import { createDriverTripRoutes } from './driver-trip.routes';
import { createAdminAlertRoutes } from './admin-alert.routes';
import { createPaymentRoutes } from './payment.routes';
import { createReviewRoutes } from './review.routes';
import { createUserRoutes } from './user.routes';
import { createVehicleRoutes } from './vehicle.routes';

export const createApiRouter = (): Router => {
  const router = Router();

  router.use('/auth', createAuthRoutes());
  router.use('/users', createUserRoutes());
  router.use('/drivers', createDriverRoutes());
  router.use('/vehicles', createVehicleRoutes());
  router.use('/fare-rules', createFareRuleRoutes());
  router.use('/bookings', createBookingRoutes());
  router.use('/payments', createPaymentRoutes());
  router.use('/reviews', createReviewRoutes());
  router.use('/dashboard', createDashboardRoutes());
  router.use('/fleet', createFleetRoutes());
  router.use('/trips', createDriverTripRoutes());
  router.use('/admin-alerts', createAdminAlertRoutes());

  return router;
};
