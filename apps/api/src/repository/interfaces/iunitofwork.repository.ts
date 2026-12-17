import { Prisma } from "@prisma/client";
import { IUserRepository } from "./iuser.repository";
import { IAccountRepository } from "./iaccount.repository";
import { IUserSessionRepository } from "./iuser-session.repository";
import { ICategoryRepository } from "./icategory.repository";
import { IPostRepository } from "./ipost.repository";
import { ICmsPageRepository } from "./icms-page.repository";
import { IContactMessageRepository } from "./icontact-message.repository";
import { ISubscriberRepository } from "./isubscriber.repository";
import { INotificationRepository } from "./inotification.repository";
import { IMenuRepository } from "./imenu.repository";
import { IVehicleTypeRepository } from "./ivehicle-type.repository";
import { IDriverRepository } from "./idriver.repository";
import { IVehicleRepository } from "./ivehicle.repository";
import { IBookingRepository } from "./ibooking.repository";
import { IFareRuleRepository } from "./ifare-rule.repository";
import { IFleetBookingRepository, IFleetCarRepository, IFleetDriverRepository } from "./iown-fleet.repository";
import { IPaymentRepository } from "./ipayment.repository";
import { IReviewRepository } from "./ireview.repository";
import { IReportRepository } from "./ireport.repository";

export default interface IUnitOfWork {
  User: IUserRepository;
  Account: IAccountRepository;
  UserSession: IUserSessionRepository;
  Category: ICategoryRepository;
  Post: IPostRepository;
  CmsPage: ICmsPageRepository;
  ContactMessage: IContactMessageRepository;
  Subscriber: ISubscriberRepository;
  Notification: INotificationRepository;
  Menu: IMenuRepository;
  VehicleType: IVehicleTypeRepository;
  Driver: IDriverRepository;
  Vehicle: IVehicleRepository;
  Booking: IBookingRepository;
  FareRule: IFareRuleRepository;
  /** The company's own cars - not the partner vehicles the marketplace quotes. */
  FleetCar: IFleetCarRepository;
  /** Employed drivers, who hold no login. */
  FleetDriver: IFleetDriverRepository;
  FleetBooking: IFleetBookingRepository;
  Payment: IPaymentRepository;
  Review: IReviewRepository;
  Report: IReportRepository;

  /**
   * Executes a set of operations within a database transaction.
   *
   * @param callback - A function that receives a Prisma transaction client and performs database operations.
   * @returns A promise that resolves to the result of the transaction.
   */
  transaction<T>(
    callback: (prisma: Prisma.TransactionClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number }
  ): Promise<T>;
}
