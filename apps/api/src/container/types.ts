/**
 * Container binding identifiers (InversifyJS).
 * Every injectable is resolved through one of these symbols, never by concrete class,
 * so implementations can be swapped (e.g. mocked repositories in tests).
 */
export const TYPES = {
  // Infrastructure
  PrismaClient: Symbol.for('PrismaClient'),
  TransactionManager: Symbol.for('TransactionManager'),

  // Repositories
  UserRepository: Symbol.for('UserRepository'),
  DriverRepository: Symbol.for('DriverRepository'),
  DriverAvailabilityRepository: Symbol.for('DriverAvailabilityRepository'),
  VehicleRepository: Symbol.for('VehicleRepository'),
  LocationRepository: Symbol.for('LocationRepository'),
  FareRuleRepository: Symbol.for('FareRuleRepository'),
  BookingRepository: Symbol.for('BookingRepository'),
  PaymentRepository: Symbol.for('PaymentRepository'),
  ReviewRepository: Symbol.for('ReviewRepository'),
  DashboardRepository: Symbol.for('DashboardRepository'),
  FleetDriverRepository: Symbol.for('FleetDriverRepository'),
  FleetCarRepository: Symbol.for('FleetCarRepository'),
  FleetBookingRepository: Symbol.for('FleetBookingRepository'),
  AdminAlertRepository: Symbol.for('AdminAlertRepository'),

  // Services
  PasswordService: Symbol.for('PasswordService'),
  TokenService: Symbol.for('TokenService'),
  AuthService: Symbol.for('AuthService'),
  UserService: Symbol.for('UserService'),
  DriverService: Symbol.for('DriverService'),
  VehicleService: Symbol.for('VehicleService'),
  FareService: Symbol.for('FareService'),
  BookingService: Symbol.for('BookingService'),
  PaymentService: Symbol.for('PaymentService'),
  ReviewService: Symbol.for('ReviewService'),
  DashboardService: Symbol.for('DashboardService'),
  FleetDriverService: Symbol.for('FleetDriverService'),
  FleetCarService: Symbol.for('FleetCarService'),
  FleetBookingService: Symbol.for('FleetBookingService'),
  AdminAlertService: Symbol.for('AdminAlertService'),
  RealtimeService: Symbol.for('RealtimeService'),

  // Controllers
  AuthController: Symbol.for('AuthController'),
  UserController: Symbol.for('UserController'),
  DriverController: Symbol.for('DriverController'),
  VehicleController: Symbol.for('VehicleController'),
  FareRuleController: Symbol.for('FareRuleController'),
  BookingController: Symbol.for('BookingController'),
  PaymentController: Symbol.for('PaymentController'),
  ReviewController: Symbol.for('ReviewController'),
  DashboardController: Symbol.for('DashboardController'),
  FleetController: Symbol.for('FleetController'),
  DriverTripController: Symbol.for('DriverTripController'),
  AdminAlertController: Symbol.for('AdminAlertController'),

  // Middlewares
  AuthMiddleware: Symbol.for('AuthMiddleware'),
} as const;
