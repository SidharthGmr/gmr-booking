import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { injectable } from 'inversify';

import IAccountService from './interfaces/IAccountService';
import ICategoryService from './interfaces/ICategoryService';
import ICmsPageService from './interfaces/ICmsPageService';
import IContactMessageService from './interfaces/IContactMessageService';
import IDateTimeService from './interfaces/IDateTimeService';
import IEmailService from './interfaces/IEmailService';
import IErrorHandlerService from './interfaces/IErrorHandlerService';
import IHttpService from './interfaces/IHttpService';
import IMediaService from './interfaces/IMediaService';
import IMenuService from './interfaces/IMenuService';
import INewsletterService from './interfaces/INewsletterService';
import INotificationService from './interfaces/INotificationService';
import IPostService from './interfaces/IPostService';
import ISubscriberService from './interfaces/ISubscriberService';
import IUnitOfService from './interfaces/IUnitOfService';
import IUserListService from './interfaces/IUserListService.ts';
import IVehicleTypeService from './interfaces/IVehicleTypeService';
import IRideService from './interfaces/IRideService';
import IDriverPortalService from './interfaces/IDriverPortalService';
import ITaxiAdminService from './interfaces/ITaxiAdminService';
import IFleetService from './interfaces/IFleetService';
import IDriverService from './interfaces/IDriverService';
import IVehicleService from './interfaces/IVehicleService';
import IBookingService from './interfaces/IBookingService';

@injectable()
export default class UnitOfService implements IUnitOfService {
  public HttpService: IHttpService;
  public AccountService: IAccountService;
  public DateTimeService: IDateTimeService;
  public NewsletterService: INewsletterService;
  public UserListService: IUserListService;
  public EmailService: IEmailService;
  public ErrorHandlerService: IErrorHandlerService;
  public CategoryService: ICategoryService;
  public PostService: IPostService;
  public CmsPageService: ICmsPageService;
  public ContactMessageService: IContactMessageService;
  public SubscriberService: ISubscriberService;
  public NotificationService: INotificationService;
  public MediaService: IMediaService;
  public MenuService: IMenuService;
  public VehicleTypeService: IVehicleTypeService;
  public RideService: IRideService;
  public DriverPortalService: IDriverPortalService;
  public TaxiAdminService: ITaxiAdminService;
  public FleetService: IFleetService;
  public DriverService: IDriverService;
  public VehicleService: IVehicleService;
  public BookingService: IBookingService;

  constructor(
    httpService = container.get<IHttpService>(TYPES.IHttpService),
    accountService = container.get<IAccountService>(TYPES.IAccountService),
    dateTimeService = container.get<IDateTimeService>(TYPES.IDateTimeService),
    newsletterService = container.get<INewsletterService>(TYPES.INewsletterService),
    emailService = container.get<IEmailService>(TYPES.IEmailService),
    errorHandlerService = container.get<IErrorHandlerService>(TYPES.IErrorHandlerService),
    userListService = container.get<IUserListService>(TYPES.IUserListService),
    categoryService = container.get<ICategoryService>(TYPES.ICategoryService),
    postService = container.get<IPostService>(TYPES.IPostService),
    cmsPageService = container.get<ICmsPageService>(TYPES.ICmsPageService),
    contactMessageService = container.get<IContactMessageService>(TYPES.IContactMessageService),
    subscriberService = container.get<ISubscriberService>(TYPES.ISubscriberService),
    notificationService = container.get<INotificationService>(TYPES.INotificationService),
    mediaService = container.get<IMediaService>(TYPES.IMediaService),
    menuService = container.get<IMenuService>(TYPES.IMenuService),
    vehicleTypeService = container.get<IVehicleTypeService>(TYPES.IVehicleTypeService),
    rideService = container.get<IRideService>(TYPES.IRideService),
    driverPortalService = container.get<IDriverPortalService>(TYPES.IDriverPortalService),
    taxiAdminService = container.get<ITaxiAdminService>(TYPES.ITaxiAdminService),
    fleetService = container.get<IFleetService>(TYPES.IFleetService),
    driverService = container.get<IDriverService>(TYPES.IDriverService),
    vehicleService = container.get<IVehicleService>(TYPES.IVehicleService),
    bookingService = container.get<IBookingService>(TYPES.IBookingService),
  ) {
    this.HttpService = httpService;
    this.AccountService = accountService;
    this.DateTimeService = dateTimeService;
    this.NewsletterService = newsletterService;
    this.EmailService = emailService;
    this.ErrorHandlerService = errorHandlerService;
    this.UserListService = userListService;
    this.CategoryService = categoryService;
    this.PostService = postService;
    this.CmsPageService = cmsPageService;
    this.ContactMessageService = contactMessageService;
    this.SubscriberService = subscriberService;
    this.NotificationService = notificationService;
    this.MediaService = mediaService;
    this.MenuService = menuService;
    this.VehicleTypeService = vehicleTypeService;
    this.RideService = rideService;
    this.DriverPortalService = driverPortalService;
    this.TaxiAdminService = taxiAdminService;
    this.FleetService = fleetService;
    this.DriverService = driverService;
    this.VehicleService = vehicleService;
    this.BookingService = bookingService;
  }
}
