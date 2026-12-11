import { Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import { container } from "../config/ioc.config";
import IUnitOfWork from "./interfaces/iunitofwork.repository";
import { TYPES } from "../config/ioc.types";
import { IUserRepository } from "./interfaces/iuser.repository";
import { IAccountRepository } from "./interfaces/iaccount.repository";
import { IUserSessionRepository } from "./interfaces/iuser-session.repository";
import { ICategoryRepository } from "./interfaces/icategory.repository";
import { IPostRepository } from "./interfaces/ipost.repository";
import { ICmsPageRepository } from "./interfaces/icms-page.repository";
import { IContactMessageRepository } from "./interfaces/icontact-message.repository";
import { ISubscriberRepository } from "./interfaces/isubscriber.repository";
import { INotificationRepository } from "./interfaces/inotification.repository";
import { IMenuRepository } from "./interfaces/imenu.repository";
import { IVehicleTypeRepository } from "./interfaces/ivehicle-type.repository";
import { IDriverRepository } from "./interfaces/idriver.repository";
import { IVehicleRepository } from "./interfaces/ivehicle.repository";
import { IBookingRepository } from "./interfaces/ibooking.repository";
import { IFareRuleRepository } from "./interfaces/ifare-rule.repository";
import { IFleetBookingRepository, IFleetCarRepository, IFleetDriverRepository } from "./interfaces/iown-fleet.repository";
import { IPaymentRepository } from "./interfaces/ipayment.repository";
import { IReviewRepository } from "./interfaces/ireview.repository";
import { IReportRepository } from "./interfaces/ireport.repository";

export default class UnitOfWork implements IUnitOfWork {
  public User: IUserRepository;
  public Account: IAccountRepository;
  public UserSession: IUserSessionRepository;
  public Category: ICategoryRepository;
  public Post: IPostRepository;
  public CmsPage: ICmsPageRepository;
  public ContactMessage: IContactMessageRepository;
  public Subscriber: ISubscriberRepository;
  public Notification: INotificationRepository;
  public Menu: IMenuRepository;
  public VehicleType: IVehicleTypeRepository;
  public Driver: IDriverRepository;
  public Vehicle: IVehicleRepository;
  public Booking: IBookingRepository;
  public FareRule: IFareRuleRepository;
  public FleetCar: IFleetCarRepository;
  public FleetDriver: IFleetDriverRepository;
  public FleetBooking: IFleetBookingRepository;
  public Payment: IPaymentRepository;
  public Review: IReviewRepository;
  public Report: IReportRepository;

  constructor(
    user = container.get<IUserRepository>(TYPES.IUserRepository),
    account = container.get<IAccountRepository>(TYPES.IAccountRepository),
    userSession = container.get<IUserSessionRepository>(TYPES.IUserSessionRepository),
    category = container.get<ICategoryRepository>(TYPES.ICategoryRepository),
    post = container.get<IPostRepository>(TYPES.IPostRepository),
    cmsPage = container.get<ICmsPageRepository>(TYPES.ICmsPageRepository),
    contactMessage = container.get<IContactMessageRepository>(TYPES.IContactMessageRepository),
    subscriber = container.get<ISubscriberRepository>(TYPES.ISubscriberRepository),
    notification = container.get<INotificationRepository>(TYPES.INotificationRepository),
    menu = container.get<IMenuRepository>(TYPES.IMenuRepository),
    vehicleType = container.get<IVehicleTypeRepository>(TYPES.IVehicleTypeRepository),
    driver = container.get<IDriverRepository>(TYPES.IDriverRepository),
    vehicle = container.get<IVehicleRepository>(TYPES.IVehicleRepository),
    booking = container.get<IBookingRepository>(TYPES.IBookingRepository),
    fareRule = container.get<IFareRuleRepository>(TYPES.IFareRuleRepository),
    fleetCar = container.get<IFleetCarRepository>(TYPES.IFleetCarRepository),
    fleetDriver = container.get<IFleetDriverRepository>(TYPES.IFleetDriverRepository),
    fleetBooking = container.get<IFleetBookingRepository>(TYPES.IFleetBookingRepository),
    payment = container.get<IPaymentRepository>(TYPES.IPaymentRepository),
    review = container.get<IReviewRepository>(TYPES.IReviewRepository),
    report = container.get<IReportRepository>(TYPES.IReportRepository),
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
    this.FareRule = fareRule;
    this.FleetCar = fleetCar;
    this.FleetDriver = fleetDriver;
    this.FleetBooking = fleetBooking;
    this.Payment = payment;
    this.Review = review;
    this.Report = report;
  }

  // Prisma's defaults (maxWait 2s / timeout 5s) are too tight for this app: the
  // database is remote, so a handful of sequential queries inside one interactive
  // transaction can exceed 5s and fail with "Transaction already closed".
  // Callers can still override either value.
  async transaction<T>(
    callback: (prisma: Prisma.TransactionClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number }
  ): Promise<T> {
    return prisma.$transaction(callback, {
      maxWait: options?.maxWait ?? 10_000,
      timeout: options?.timeout ?? 20_000,
    });
  }
}
