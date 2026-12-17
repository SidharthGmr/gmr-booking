import { IAccountService } from "./Iaccount.service";
import { IUserService } from "./Iuser.service";
import { IUserSessionService } from "./Iuser-session.service";
import { ICategoryService } from "./Icategory.service";
import { IPostService } from "./Ipost.service";
import { ICmsPageService } from "./Icms-page.service";
import { IContactMessageService } from "./Icontact-message.service";
import { ISubscriberService } from "./Isubscriber.service";
import { INotificationService } from "./Inotification.service";
import { IMenuService } from "./Imenu.service";
import { IVehicleTypeService } from "./Ivehicle-type.service";
import { IDriverService } from "./Idriver.service";
import { IVehicleService } from "./Ivehicle.service";
import { IBookingService } from "./Ibooking.service";
import { IFareService } from "./Ifare.service";
import { IFareRuleService } from "./Ifare-rule.service";
import { IOwnFleetService } from "./Iown-fleet.service";
import { IPaymentService } from "./Ipayment.service";
import { IReviewService } from "./Ireview.service";
import { IReportService } from "./Ireport.service";

export default interface IUnitOfService {
  User: IUserService;
  Account: IAccountService;
  UserSession: IUserSessionService;
  Category: ICategoryService;
  Post: IPostService;
  CmsPage: ICmsPageService;
  ContactMessage: IContactMessageService;
  Subscriber: ISubscriberService;
  Notification: INotificationService;
  Menu: IMenuService;
  VehicleType: IVehicleTypeService;
  Driver: IDriverService;
  Vehicle: IVehicleService;
  Booking: IBookingService;
  Fare: IFareService;
  FareRule: IFareRuleService;
  /** Company-owned cars, employed drivers and counter rentals. */
  OwnFleet: IOwnFleetService;
  Payment: IPaymentService;
  Review: IReviewService;
  Report: IReportService;
}
