import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IAuthService from './interfaces/IAuthService';
import type IBookingService from './interfaces/IBookingService';
import type IDashboardService from './interfaces/IDashboardService';
import type IDriverService from './interfaces/IDriverService';
import type IDriverTripService from './interfaces/IDriverTripService';
import type IFareService from './interfaces/IFareService';
import type IFleetService from './interfaces/IFleetService';
import type IGeocodingService from './interfaces/IGeocodingService';
import type IPaymentService from './interfaces/IPaymentService';
import type IReviewService from './interfaces/IReviewService';
import type IRoutingService from './interfaces/IRoutingService';
import type IUnitOfService from './interfaces/IUnitOfService';
import type IUserService from './interfaces/IUserService';
import type IVehicleService from './interfaces/IVehicleService';

/** Aggregates every service behind one resolvable object. */
@injectable()
export default class UnitOfService implements IUnitOfService {
  public AuthService: IAuthService;
  public BookingService: IBookingService;
  public DashboardService: IDashboardService;
  public DriverService: IDriverService;
  public DriverTripService: IDriverTripService;
  public FareService: IFareService;
  public FleetService: IFleetService;
  public GeocodingService: IGeocodingService;
  public PaymentService: IPaymentService;
  public ReviewService: IReviewService;
  public RoutingService: IRoutingService;
  public UserService: IUserService;
  public VehicleService: IVehicleService;

  constructor(
    authService = container.get<IAuthService>(TYPES.IAuthService),
    bookingService = container.get<IBookingService>(TYPES.IBookingService),
    dashboardService = container.get<IDashboardService>(TYPES.IDashboardService),
    driverService = container.get<IDriverService>(TYPES.IDriverService),
    driverTripService = container.get<IDriverTripService>(TYPES.IDriverTripService),
    fareService = container.get<IFareService>(TYPES.IFareService),
    fleetService = container.get<IFleetService>(TYPES.IFleetService),
    geocodingService = container.get<IGeocodingService>(TYPES.IGeocodingService),
    paymentService = container.get<IPaymentService>(TYPES.IPaymentService),
    reviewService = container.get<IReviewService>(TYPES.IReviewService),
    routingService = container.get<IRoutingService>(TYPES.IRoutingService),
    userService = container.get<IUserService>(TYPES.IUserService),
    vehicleService = container.get<IVehicleService>(TYPES.IVehicleService),
  ) {
    this.AuthService = authService;
    this.BookingService = bookingService;
    this.DashboardService = dashboardService;
    this.DriverService = driverService;
    this.DriverTripService = driverTripService;
    this.FareService = fareService;
    this.FleetService = fleetService;
    this.GeocodingService = geocodingService;
    this.PaymentService = paymentService;
    this.ReviewService = reviewService;
    this.RoutingService = routingService;
    this.UserService = userService;
    this.VehicleService = vehicleService;
  }
}
