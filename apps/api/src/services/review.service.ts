import {
  BookingStatusEnum,
  CreateReviewModel,
  DriverRatingSummaryDto,
  ListResponseDto,
  ReviewDto,
  ReviewFilterParams,
} from "@cms/types";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ClientError from "../exceptions/client-error";
import ConflictError from "../exceptions/conflict-error";
import ForbiddenError from "../exceptions/forbidden-error";
import NotFoundError from "../exceptions/not-found-error";
import { reviewSelect, toReviewDto } from "../repository/booking.repository";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { INotificationService } from "./interfaces/Inotification.service";
import { IReviewService } from "./interfaces/Ireview.service";

/**
 * Ratings.
 *
 * Every rule here is also a database constraint or a status check, not a convention: one
 * review per booking is a unique index, the rating range is checked by the validator and
 * the column, and only the ride's own customer can write one.
 */
@injectable()
export class ReviewService implements IReviewService {
  constructor(
    @inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork,
    @inject(TYPES.INotificationService) private notificationService: INotificationService,
  ) {}

  async getAll(filters?: ReviewFilterParams): Promise<ListResponseDto<ReviewDto>> {
    return this.unitOfWork.Review.findAll(filters);
  }

  async getForBooking(bookingId: number): Promise<ReviewDto | null> {
    return this.unitOfWork.Review.findByBookingId(bookingId);
  }

  async getDriverSummary(driverId: number): Promise<DriverRatingSummaryDto> {
    const driver = await this.unitOfWork.Driver.findById(driverId);
    if (!driver) throw new NotFoundError('Driver not found');
    return this.unitOfWork.Review.getDriverRatingSummary(driverId);
  }

  /** The reviews a driver has received, for their own screen. */
  async getForDriverUser(userId: string, filters?: ReviewFilterParams): Promise<ListResponseDto<ReviewDto>> {
    const driver = await this.unitOfWork.Driver.findByUserId(userId);
    if (!driver) throw new NotFoundError('No driver record is linked to this account');
    return this.unitOfWork.Review.findAll({ ...filters, driverId: driver.id });
  }

  /**
   * A customer rating the ride they took.
   *
   * The driver is read off the booking rather than taken from the request: a body that
   * could name its own driver would let anyone write a one-star review against a driver
   * they never met.
   *
   * The driver's stored average is recomputed inside the same transaction, so a rating and
   * the average it feeds can never be half-written.
   */
  async create(model: CreateReviewModel, customerUserId: string): Promise<ReviewDto> {
    const booking = await this.unitOfWork.Booking.findById(model.bookingId);
    if (!booking) throw new NotFoundError('Booking not found');

    if (booking.customerId !== customerUserId) {
      throw new ForbiddenError('You can only rate a ride you took');
    }

    if (booking.status !== BookingStatusEnum.Completed) {
      throw new ConflictError('You can rate a ride once it is complete');
    }

    if (booking.driverId == null) {
      throw new ClientError('This ride has no driver to rate');
    }

    const existing = await this.unitOfWork.Review.findByBookingId(booking.id);
    if (existing) throw new ConflictError('You have already rated this ride');

    const driverId = booking.driverId;

    const review = await this.unitOfWork.transaction(async (transactionClient) => {
      const row = await transactionClient.review.create({
        data: {
          bookingId: booking.id,
          customerId: customerUserId,
          driverId,
          rating: model.rating,
          comment: model.comment ?? null,
        },
        select: reviewSelect,
      });

      await this.unitOfWork.Driver.recalculateRating(driverId, transactionClient);

      return toReviewDto(row);
    });

    const driver = await this.unitOfWork.Driver.findById(driverId);

    void this.notificationService.notifyReviewSubmitted({
      bookingId: booking.id,
      bookingNumber: booking.bookingNumber,
      driverId,
      driverUserId: driver?.userId ?? null,
      rating: review.rating,
      comment: review.comment,
      actorUserId: customerUserId,
    });

    return review;
  }
}
