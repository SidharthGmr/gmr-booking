import IAccountService from './IAccountService';
import ICategoryService from './ICategoryService';
import ICmsPageService from './ICmsPageService';
import IContactMessageService from './IContactMessageService';
import IDateTimeService from './IDateTimeService';
import IEmailService from './IEmailService';
import IErrorHandlerService from './IErrorHandlerService';
import IHttpService from './IHttpService';
import IMediaService from './IMediaService';
import IMenuService from './IMenuService';
import INewsletterService from './INewsletterService';
import INotificationService from './INotificationService';
import IPostService from './IPostService';
import ISubscriberService from './ISubscriberService';
import IUserListService from './IUserListService.ts';
import IVehicleTypeService from './IVehicleTypeService';
import IRideService from './IRideService';
import IDriverPortalService from './IDriverPortalService';
import ITaxiAdminService from './ITaxiAdminService';
import IFleetService from './IFleetService';
import IDriverService from './IDriverService';
import IVehicleService from './IVehicleService';
import IBookingService from './IBookingService';

export default interface IUnitOfService {
  HttpService: IHttpService;
  AccountService: IAccountService;
  DateTimeService: IDateTimeService;
  NewsletterService: INewsletterService;
  EmailService: IEmailService;
  ErrorHandlerService: IErrorHandlerService;
  UserListService: IUserListService;
  CategoryService: ICategoryService;
  PostService: IPostService;
  CmsPageService: ICmsPageService;
  ContactMessageService: IContactMessageService;
  SubscriberService: ISubscriberService;
  NotificationService: INotificationService;
  MediaService: IMediaService;
  MenuService: IMenuService;
  VehicleTypeService: IVehicleTypeService;
  /** The rider's own rides: quotes, booking, cancelling, rating. */
  RideService: IRideService;
  /** The driver's own portal: requests, trips, garage, ratings. */
  DriverPortalService: IDriverPortalService;
  /** Back-office pricing, takings and feedback. */
  TaxiAdminService: ITaxiAdminService;
  /** Company-owned cars and counter rentals. */
  FleetService: IFleetService;
  DriverService: IDriverService;
  VehicleService: IVehicleService;
  BookingService: IBookingService;
}
