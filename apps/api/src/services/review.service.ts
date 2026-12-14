import {
  BookingStatus,
  CreateReviewDto,
  IRatingSummary,
  IReview,
  PaginatedData,
  ReviewListParams,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { ITransactionManager } from '../interfaces/common/transaction-manager.interface';
import {
  IBookingRepository,
  IDriverRepository,
  IReviewRepository,
} from '../interfaces/repositories';
import { IDriverService, IReviewService } from '../interfaces/services';
import { toReviewModel, toReviewWithRelationsModel } from '../mappers/review.mapper';
import { AppError } from '../utils/app-error';
import { toPaginated } from '../utils/pagination';

@injectable()
export class ReviewService implements IReviewService {
  constructor(
    @inject(TYPES.ReviewRepository) private readonly reviewRepository: IReviewRepository,
    @inject(TYPES.BookingRepository) private readonly bookingRepository: IBookingRepository,
    @inject(TYPES.DriverRepository) private readonly driverRepository: IDriverRepository,
    @inject(TYPES.DriverService) private readonly driverService: IDriverService,
    @inject(TYPES.TransactionManager) private readonly transactions: ITransactionManager,
  ) {}

  async create(customerId: string, dto: CreateReviewDto): Promise<IReview> {
    const booking = await this.bookingRepository.findById(dto.bookingId);
    if (!booking || booking.customerId !== customerId) throw AppError.notFound('Booking');
    if (booking.status !== BookingStatus.COMPLETED || !booking.driverId) {
      throw AppError.conflict('You can rate a driver only after the ride is completed');
    }
    if (booking.review || (await this.reviewRepository.findByBookingId(booking.id))) {
      throw AppError.conflict('You have already rated this ride');
    }

    const driverId = booking.driverId;
    const review = await this.transactions.run(async (tx) => {
      const created = await this.reviewRepository.create(
        {
          bookingId: booking.id,
          customerId,
          driverId,
          rating: dto.rating,
          comment: dto.comment?.trim() || null,
        },
        tx,
      );
      // Recompute from source of truth rather than incrementally, to avoid drift.
      const { average, count } = await this.reviewRepository.aggregateForDriver(driverId, tx);
      await this.driverRepository.update(
        driverId,
        { averageRating: average, totalRatings: count },
        tx,
      );
      return created;
    });

    return toReviewModel(review);
  }

  async listForDriverUser(
    userId: string,
    params: ReviewListParams,
  ): Promise<PaginatedData<IReview>> {
    const driver = await this.driverService.getEntityByUserId(userId);
    const result = await this.reviewRepository.findMany({ ...params, driverId: driver.id });
    return toPaginated(result, params, toReviewWithRelationsModel);
  }

  async getSummaryForDriverUser(userId: string): Promise<IRatingSummary> {
    const driver = await this.driverService.getEntityByUserId(userId);
    const distribution = await this.reviewRepository.distributionForDriver(driver.id);
    return {
      averageRating: Number(driver.averageRating),
      totalRatings: driver.totalRatings,
      distribution,
    };
  }

  async listAll(params: ReviewListParams): Promise<PaginatedData<IReview>> {
    const result = await this.reviewRepository.findMany(params);
    return toPaginated(result, params, toReviewWithRelationsModel);
  }
}
