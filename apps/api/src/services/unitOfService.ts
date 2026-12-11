import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import IUnitOfService from "./interfaces/iunitof.service";
import { IAccountService } from "./interfaces/Iaccount.service";
import { IUserService } from "./interfaces/Iuser.service";
import { IUserSessionService } from "./interfaces/Iuser-session.service";
import { ICategoryService } from "./interfaces/Icategory.service";
import { IPostService } from "./interfaces/Ipost.service";
import { ICmsPageService } from "./interfaces/Icms-page.service";
import { IContactMessageService } from "./interfaces/Icontact-message.service";
import { ISubscriberService } from "./interfaces/Isubscriber.service";
import { INotificationService } from "./interfaces/Inotification.service";
import { IMenuService } from "./interfaces/Imenu.service";
import { IVehicleTypeService } from "./interfaces/Ivehicle-type.service";
import { IDriverService } from "./interfaces/Idriver.service";
import { IVehicleService } from "./interfaces/Ivehicle.service";
import { IBookingService } from "./interfaces/Ibooking.service";
import { IFareService } from "./interfaces/Ifare.service";
import { IFareRuleService } from "./interfaces/Ifare-rule.service";
import { IOwnFleetService } from "./interfaces/Iown-fleet.service";
import { IPaymentService } from "./interfaces/Ipayment.service";
import { IReviewService } from "./interfaces/Ireview.service";
import { IReportService } from "./interfaces/Ireport.service";

export default class UnitOfService implements IUnitOfService {
  public User: IUserService;
  public Account: IAccountService;
  public UserSession: IUserSessionService;
  public Category: ICategoryService;
  public Post: IPostService;
  public CmsPage: ICmsPageService;
  public ContactMessage: IContactMessageService;
  public Subscriber: ISubscriberService;
  public Notification: INotificationService;
  public Menu: IMenuService;
  public VehicleType: IVehicleTypeService;
  public Driver: IDriverService;
  public Vehicle: IVehicleService;
  public Booking: IBookingService;
  public Fare: IFareService;
  public FareRule: IFareRuleService;
  public OwnFleet: IOwnFleetService;
  public Payment: IPaymentService;
  public Review: IReviewService;
  public Report: IReportService;

  constructor(
    user = container.get<IUserService>(TYPES.IUserService),
    account = container.get<IAccountService>(TYPES.IAccountService),
    userSession = container.get<IUserSessionService>(TYPES.IUserSessionService),
    category = container.get<ICategoryService>(TYPES.ICategoryService),
    post = container.get<IPostService>(TYPES.IPostService),
    cmsPage = container.get<ICmsPageService>(TYPES.ICmsPageService),
    contactMessage = container.get<IContactMessageService>(TYPES.IContactMessageService),
    subscriber = container.get<ISubscriberService>(TYPES.ISubscriberService),
    notification = container.get<INotificationService>(TYPES.INotificationService),
    menu = container.get<IMenuService>(TYPES.IMenuService),
    vehicleType = container.get<IVehicleTypeService>(TYPES.IVehicleTypeService),
    driver = container.get<IDriverService>(TYPES.IDriverService),
    vehicle = container.get<IVehicleService>(TYPES.IVehicleService),
    booking = container.get<IBookingService>(TYPES.IBookingService),
    fare = container.get<IFareService>(TYPES.IFareService),
    fareRule = container.get<IFareRuleService>(TYPES.IFareRuleService),
    ownFleet = container.get<IOwnFleetService>(TYPES.IOwnFleetService),
    payment = container.get<IPaymentService>(TYPES.IPaymentService),
    review = container.get<IReviewService>(TYPES.IReviewService),
    report = container.get<IReportService>(TYPES.IReportService),
  ) {
    this.User = user;
    this.Account = account;
    this.UserSession = userSession;
    this.Category = category;
    this.Post = post;
    this.CmsPage = cmsPage;
    this.ContactMessage = contactMessage;
    this.Subscriber = subscriber;
    this.Notification = notification;
    this.Menu = menu;
    this.VehicleType = vehicleType;
    this.Driver = driver;
    this.Vehicle = vehicle;
    this.Booking = booking;
    this.Fare = fare;
    this.FareRule = fareRule;
    this.OwnFleet = ownFleet;
    this.Payment = payment;
    this.Review = review;
    this.Report = report;
  }
}
