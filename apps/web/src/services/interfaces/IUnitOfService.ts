import type IAuthService from './IAuthService';
import type IBookingService from './IBookingService';
import type IDashboardService from './IDashboardService';
import type IDriverService from './IDriverService';
import type IDriverTripService from './IDriverTripService';
import type IFareService from './IFareService';
import type IFleetService from './IFleetService';
import type IGeocodingService from './IGeocodingService';
import type IPaymentService from './IPaymentService';
import type IReviewService from './IReviewService';
import type IRoutingService from './IRoutingService';
import type IUserService from './IUserService';
import type IVehicleService from './IVehicleService';

/** Every service behind one resolvable object — hooks depend on this alone. */
export default interface IUnitOfService {
  AuthService: IAuthService;
  BookingService: IBookingService;
  DashboardService: IDashboardService;
  DriverService: IDriverService;
  DriverTripService: IDriverTripService;
  FareService: IFareService;
  FleetService: IFleetService;
  GeocodingService: IGeocodingService;
  PaymentService: IPaymentService;
  ReviewService: IReviewService;
  RoutingService: IRoutingService;
  UserService: IUserService;
  VehicleService: IVehicleService;
}
