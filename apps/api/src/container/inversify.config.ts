import { PrismaClient } from '@prisma/client';
import { Container } from 'inversify';
import { TYPES } from './types';

import { prisma } from '../database/prisma';
import { TransactionManager } from '../database/transaction-manager';
import { ITransactionManager } from '../interfaces/common/transaction-manager.interface';

import {
  IBookingRepository,
  IDashboardRepository,
  IDriverAvailabilityRepository,
  IDriverRepository,
  IFareRuleRepository,
  IAdminAlertRepository,
  IFleetBookingRepository,
  IFleetCarRepository,
  IFleetDriverRepository,
  ILocationRepository,
  IPaymentRepository,
  IReviewRepository,
  IUserRepository,
  IVehicleRepository,
} from '../interfaces/repositories';
import { BookingRepository } from '../repositories/booking.repository';
import { DashboardRepository } from '../repositories/dashboard.repository';
import { DriverAvailabilityRepository } from '../repositories/driver-availability.repository';
import { DriverRepository } from '../repositories/driver.repository';
import { FareRuleRepository } from '../repositories/fare-rule.repository';
import { FleetBookingRepository } from '../repositories/fleet-booking.repository';
import { FleetCarRepository } from '../repositories/fleet-car.repository';
import { FleetDriverRepository } from '../repositories/fleet-driver.repository';
import { LocationRepository } from '../repositories/location.repository';
import { PaymentRepository } from '../repositories/payment.repository';
import { ReviewRepository } from '../repositories/review.repository';
import { UserRepository } from '../repositories/user.repository';
import { VehicleRepository } from '../repositories/vehicle.repository';

import {
  IAuthService,
  IBookingService,
  IDashboardService,
  IDriverService,
  IFareService,
  IAdminAlertService,
  IFleetBookingService,
  IFleetCarService,
  IFleetDriverService,
  IPasswordService,
  IRealtimeService,
  IPaymentService,
  IReviewService,
  ITokenService,
  IUserService,
  IVehicleService,
} from '../interfaces/services';
import { AuthService } from '../services/auth.service';
import { BookingService } from '../services/booking.service';
import { DashboardService } from '../services/dashboard.service';
import { DriverService } from '../services/driver.service';
import { FareService } from '../services/fare.service';
import { FleetBookingService } from '../services/fleet-booking.service';
import { FleetCarService } from '../services/fleet-car.service';
import { FleetDriverService } from '../services/fleet-driver.service';
import { PasswordService } from '../services/password.service';
import { RealtimeService } from '../realtime/realtime.service';
import { PaymentService } from '../services/payment.service';
import { ReviewService } from '../services/review.service';
import { TokenService } from '../services/token.service';
import { UserService } from '../services/user.service';
import { VehicleService } from '../services/vehicle.service';

import { AuthController } from '../controllers/auth.controller';
import { BookingController } from '../controllers/booking.controller';
import { DashboardController } from '../controllers/dashboard.controller';
import { DriverController } from '../controllers/driver.controller';
import { FareRuleController } from '../controllers/fare-rule.controller';
import { FleetController } from '../controllers/fleet.controller';
import { DriverTripController } from '../controllers/driver-trip.controller';
import { AdminAlertController } from '../controllers/admin-alert.controller';
import { AdminAlertRepository } from '../repositories/admin-alert.repository';
import { AdminAlertService } from '../services/admin-alert.service';
import { PaymentController } from '../controllers/payment.controller';
import { ReviewController } from '../controllers/review.controller';
import { UserController } from '../controllers/user.controller';
import { VehicleController } from '../controllers/vehicle.controller';

import { AuthMiddleware } from '../middlewares/auth.middleware';

/**
 * Composition root: every controller, service and repository is bound here
 * against its TYPES symbol + interface. All are stateless singletons.
 */
export const container = new Container({ defaultScope: 'Singleton' });

// Infrastructure
container.bind<PrismaClient>(TYPES.PrismaClient).toConstantValue(prisma);
container.bind<ITransactionManager>(TYPES.TransactionManager).to(TransactionManager);

// Repositories
container.bind<IUserRepository>(TYPES.UserRepository).to(UserRepository);
container.bind<IDriverRepository>(TYPES.DriverRepository).to(DriverRepository);
container
  .bind<IDriverAvailabilityRepository>(TYPES.DriverAvailabilityRepository)
  .to(DriverAvailabilityRepository);
container.bind<IVehicleRepository>(TYPES.VehicleRepository).to(VehicleRepository);
container.bind<ILocationRepository>(TYPES.LocationRepository).to(LocationRepository);
container.bind<IFareRuleRepository>(TYPES.FareRuleRepository).to(FareRuleRepository);
container.bind<IBookingRepository>(TYPES.BookingRepository).to(BookingRepository);
container.bind<IPaymentRepository>(TYPES.PaymentRepository).to(PaymentRepository);
container.bind<IReviewRepository>(TYPES.ReviewRepository).to(ReviewRepository);
container.bind<IDashboardRepository>(TYPES.DashboardRepository).to(DashboardRepository);
container.bind<IFleetDriverRepository>(TYPES.FleetDriverRepository).to(FleetDriverRepository);
container.bind<IFleetCarRepository>(TYPES.FleetCarRepository).to(FleetCarRepository);
container.bind<IFleetBookingRepository>(TYPES.FleetBookingRepository).to(FleetBookingRepository);
container.bind<IAdminAlertRepository>(TYPES.AdminAlertRepository).to(AdminAlertRepository);

// Services
container.bind<IPasswordService>(TYPES.PasswordService).to(PasswordService);
container.bind<ITokenService>(TYPES.TokenService).to(TokenService);
container.bind<IAuthService>(TYPES.AuthService).to(AuthService);
container.bind<IUserService>(TYPES.UserService).to(UserService);
container.bind<IDriverService>(TYPES.DriverService).to(DriverService);
container.bind<IVehicleService>(TYPES.VehicleService).to(VehicleService);
container.bind<IFareService>(TYPES.FareService).to(FareService);
container.bind<IBookingService>(TYPES.BookingService).to(BookingService);
container.bind<IPaymentService>(TYPES.PaymentService).to(PaymentService);
container.bind<IReviewService>(TYPES.ReviewService).to(ReviewService);
container.bind<IDashboardService>(TYPES.DashboardService).to(DashboardService);
container.bind<IFleetDriverService>(TYPES.FleetDriverService).to(FleetDriverService);
container.bind<IFleetCarService>(TYPES.FleetCarService).to(FleetCarService);
container.bind<IFleetBookingService>(TYPES.FleetBookingService).to(FleetBookingService);
container.bind<IAdminAlertService>(TYPES.AdminAlertService).to(AdminAlertService);
// Bound before the socket server exists: emits are no-ops until `attach` runs at boot.
container.bind<IRealtimeService>(TYPES.RealtimeService).to(RealtimeService);

// Controllers
container.bind<AuthController>(TYPES.AuthController).to(AuthController);
container.bind<UserController>(TYPES.UserController).to(UserController);
container.bind<DriverController>(TYPES.DriverController).to(DriverController);
container.bind<VehicleController>(TYPES.VehicleController).to(VehicleController);
container.bind<FareRuleController>(TYPES.FareRuleController).to(FareRuleController);
container.bind<BookingController>(TYPES.BookingController).to(BookingController);
container.bind<PaymentController>(TYPES.PaymentController).to(PaymentController);
container.bind<ReviewController>(TYPES.ReviewController).to(ReviewController);
container.bind<DashboardController>(TYPES.DashboardController).to(DashboardController);
container.bind<FleetController>(TYPES.FleetController).to(FleetController);
container.bind<DriverTripController>(TYPES.DriverTripController).to(DriverTripController);
container.bind<AdminAlertController>(TYPES.AdminAlertController).to(AdminAlertController);

// Middlewares
container.bind<AuthMiddleware>(TYPES.AuthMiddleware).to(AuthMiddleware);
