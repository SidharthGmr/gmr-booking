import {
  BookingStatusEnum,
  ConfirmCashPaymentModel,
  ListResponseDto,
  PaymentDto,
  PaymentFilterParams,
  PaymentListItemDto,
  PaymentModeEnum,
  PaymentSummaryDto,
} from "@cms/types";
import { PaymentMode, PaymentStatus } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ConflictError from "../exceptions/conflict-error";
import ForbiddenError from "../exceptions/forbidden-error";
import NotFoundError from "../exceptions/not-found-error";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { toMoney } from "../utils/decimal.util";
import { IPaymentService } from "./interfaces/Ipayment.service";
import { INotificationService } from "./interfaces/Inotification.service";

/**
 * Cash, for now.
 *
 * The ledger row is what makes "paid" a fact rather than a flag: it carries the amount, the
 * moment and the person who took it, and `bookingId` is unique, so a second collection is
 * refused by the database rather than by a check somebody could forget to write.
 */
@injectable()
export class PaymentService implements IPaymentService {
  constructor(
    @inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork,
    @inject(TYPES.INotificationService) private notificationService: INotificationService,
  ) {}

  async getAll(filters?: PaymentFilterParams): Promise<ListResponseDto<PaymentListItemDto>> {
    return this.unitOfWork.Payment.findAll(filters);
  }

  async getSummary(filters?: PaymentFilterParams): Promise<PaymentSummaryDto> {
    return this.unitOfWork.Payment.getSummary(filters);
  }

  /**
   * One rider's own receipts.
   *
   * The scope comes from the session and is applied last, so a `customerId` smuggled in
   * through the query string is overwritten rather than honoured. `getAll` above is the
   * whole ledger and stays behind the admin roles; this is the only way in for a rider.
   */
  async getForCustomer(customerUserId: string, filters?: PaymentFilterParams): Promise<ListResponseDto<PaymentListItemDto>> {
    return this.unitOfWork.Payment.findAll({ ...filters, customerId: customerUserId });
  }

  /**
   * The ledger row for a booking.
   *
   * Created on first read when the booking predates payments, so no caller has to cope with
   * a null that only older rows produce.
   */
  async getForBooking(bookingId: number): Promise<PaymentDto> {
    const booking = await this.unitOfWork.Booking.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found');

    const existing = await this.unitOfWork.Payment.findByBookingId(bookingId);
    if (existing) return existing;

    return this.unitOfWork.Payment.ensureForBooking(bookingId, booking.totalFare, booking.paymentMode as PaymentMode);
  }

  /** Reads the payment, and refuses if the caller is neither its rider nor its driver. */
  async getForBookingAs(bookingId: number, actorUserId: string, isAdmin: boolean): Promise<PaymentDto> {
    const booking = await this.unitOfWork.Booking.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found');

    if (!isAdmin) {
      const driver = await this.unitOfWork.Driver.findByUserId(actorUserId);
      const isRider = booking.customerId === actorUserId;
      const isDriver = driver != null && booking.driverId === driver.id;
      if (!isRider && !isDriver) throw new ForbiddenError('This payment belongs to another booking');
    }

    return this.getForBooking(bookingId);
  }

  /**
   * Records cash taken for a ride.
   *
   * Three things make this safe to expose to a driver:
   *
   * - the ride must be COMPLETED, so nobody can collect for a trip that has not happened;
   * - the amount is the booking's balance unless an admin deliberately overrides it, so a
   *   driver cannot write their own total;
   * - an already-PAID row is refused, so the same cash cannot be banked twice.
   *
   * The booking's own `paymentStatus` and `advancePaid` are updated in the same
   * transaction, so the denormalised copy on the booking and the ledger can never disagree.
   */
  async confirmCash(bookingId: number, model: ConfirmCashPaymentModel, actorUserId: string, isAdmin: boolean): Promise<PaymentDto> {
    const booking = await this.unitOfWork.Booking.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found');

    if (booking.status !== BookingStatusEnum.Completed) {
      throw new ConflictError('Cash can only be recorded once the ride is complete');
    }

    if (!isAdmin) {
      const driver = await this.unitOfWork.Driver.findByUserId(actorUserId);
      if (!driver || booking.driverId !== driver.id) {
        throw new ForbiddenError('Only the driver who made this trip, or an administrator, can record its payment');
      }
    }

    // An admin may correct an amount; a driver may not. The balance is the honest default
    // either way.
    const amount = toMoney(isAdmin && model.amount != null ? model.amount : booking.balanceDue);
    if (amount <= 0) throw new ConflictError('There is nothing outstanding on this booking');

    const method = (model.paymentMethod ?? PaymentModeEnum.Cash) as PaymentMode;

    const payment = await this.unitOfWork.transaction(async (transactionClient) => {
      // Create-if-absent, then claim it only while it is still unpaid. Two drivers - or a
      // driver and an admin - pressing the button at the same moment both issue this
      // UPDATE; one matches a row, the other matches none and is told so.
      await transactionClient.payment.upsert({
        where: { bookingId },
        create: { bookingId, amount, paymentMethod: method },
        update: {},
      });

      const claimed = await transactionClient.payment.updateMany({
        where: { bookingId, status: { not: PaymentStatus.PAID } },
        data: {
          amount,
          paymentMethod: method,
          status: PaymentStatus.PAID,
          collectedAt: new Date(),
          collectedById: actorUserId,
          notes: model.notes ?? null,
        },
      });

      if (claimed === null || claimed.count === 0) {
        throw new ConflictError('This ride has already been paid for');
      }

      await transactionClient.booking.update({
        where: { id: bookingId },
        data: {
          advancePaid: toMoney(booking.advancePaid + amount),
          balanceDue: toMoney(Math.max(0, booking.balanceDue - amount)),
          paymentStatus: toMoney(booking.advancePaid + amount) >= booking.totalFare ? PaymentStatus.PAID : PaymentStatus.PARTIALLY_PAID,
          paymentMode: method,
          updatedById: actorUserId,
        },
      });

      const row = await transactionClient.payment.findUniqueOrThrow({
        where: { bookingId },
        select: {
          id: true,
          bookingId: true,
          amount: true,
          paymentMethod: true,
          status: true,
          collectedAt: true,
          collectedById: true,
          notes: true,
          createdAt: true,
          updatedAt: true,
          booking: { select: { bookingNumber: true } },
        },
      });

      return {
        id: row.id,
        bookingId: row.bookingId,
        bookingNumber: row.booking.bookingNumber,
        amount: Number(row.amount),
        paymentMethod: row.paymentMethod,
        status: row.status,
        collectedAt: row.collectedAt,
        collectedById: row.collectedById,
        notes: row.notes,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      } satisfies PaymentDto;
    });

    void this.notificationService.notifyPaymentCollected({
      bookingId,
      bookingNumber: booking.bookingNumber,
      amount,
      customerUserId: booking.customerId,
      actorUserId,
    });

    return payment;
  }
}
