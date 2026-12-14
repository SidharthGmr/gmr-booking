import {
  AvailabilityStatus,
  DriverListParams,
  DriverStatsDto,
  IDriver,
  PaginatedData,
  UpdateAvailabilityDto,
  UpdateDriverProfileDto,
  VerificationStatus,
  VerifyDriverDto,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DriverWithRelations } from '../database/prisma.includes';
import { ITransactionManager } from '../interfaces/common/transaction-manager.interface';
import {
  IBookingRepository,
  IDriverAvailabilityRepository,
  IDriverRepository,
  IPaymentRepository,
} from '../interfaces/repositories';
import { IDriverService } from '../interfaces/services';
import { toDriverModel } from '../mappers/driver.mapper';
import { AppError } from '../utils/app-error';
import { toPaginated } from '../utils/pagination';

@injectable()
export class DriverService implements IDriverService {
  constructor(
    @inject(TYPES.DriverRepository) private readonly driverRepository: IDriverRepository,
    @inject(TYPES.DriverAvailabilityRepository)
    private readonly availabilityRepository: IDriverAvailabilityRepository,
    @inject(TYPES.BookingRepository) private readonly bookingRepository: IBookingRepository,
    @inject(TYPES.PaymentRepository) private readonly paymentRepository: IPaymentRepository,
    @inject(TYPES.TransactionManager) private readonly transactions: ITransactionManager,
  ) {}

  async getEntityByUserId(userId: string): Promise<DriverWithRelations> {
    const driver = await this.driverRepository.findByUserId(userId);
    if (!driver) throw AppError.notFound('Driver profile');
    return driver;
  }

  async getMyProfile(userId: string): Promise<IDriver> {
    return toDriverModel(await this.getEntityByUserId(userId));
  }

  async updateMyProfile(userId: string, dto: UpdateDriverProfileDto): Promise<IDriver> {
    const driver = await this.getEntityByUserId(userId);
    const licenseNumber = dto.licenseNumber?.toUpperCase();
    const licenseChanged = licenseNumber !== undefined && licenseNumber !== driver.licenseNumber;

    if (licenseChanged) {
      const owner = await this.driverRepository.findByLicenseNumber(licenseNumber);
      if (owner && owner.id !== driver.id) {
        throw AppError.conflict('This driving licence number is already registered');
      }
    }

    const updated = await this.transactions.run(async (tx) => {
      // Availability first, so the driver row returned below already reflects it.
      if (licenseChanged && driver.availability?.status === AvailabilityStatus.ONLINE) {
        await this.availabilityRepository.setStatus(driver.id, AvailabilityStatus.OFFLINE, tx);
      }
      return this.driverRepository.update(
        driver.id,
        {
          licenseNumber,
          licenseExpiry:
            dto.licenseExpiry === undefined
              ? undefined
              : dto.licenseExpiry === null
                ? null
                : new Date(dto.licenseExpiry),
          // A new licence must be re-verified before the driver can take rides again.
          ...(licenseChanged && {
            verificationStatus: VerificationStatus.PENDING,
            verificationNote: null,
            verifiedAt: null,
          }),
        },
        tx,
      );
    });

    return toDriverModel(updated);
  }

  async updateAvailability(userId: string, dto: UpdateAvailabilityDto): Promise<IDriver> {
    const driver = await this.getEntityByUserId(userId);

    if (driver.availability?.status === AvailabilityStatus.ON_TRIP) {
      throw AppError.conflict('You can change availability once your current trip is finished');
    }
    if (dto.status === AvailabilityStatus.ONLINE) {
      if (driver.verificationStatus !== VerificationStatus.VERIFIED) {
        throw AppError.forbidden('Your account must be verified by an administrator before going online');
      }
      if (!driver.vehicles.some((v) => v.isActive)) {
        throw AppError.unprocessable('Add a vehicle and set it as active before going online');
      }
    }

    await this.availabilityRepository.setStatus(driver.id, dto.status);
    return this.getMyProfile(userId);
  }

  async getMyStats(userId: string): Promise<DriverStatsDto> {
    const driver = await this.getEntityByUserId(userId);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [allTime, today, pendingCash] = await Promise.all([
      this.bookingRepository.getDriverEarnings(driver.id),
      this.bookingRepository.getDriverEarnings(driver.id, startOfToday),
      this.paymentRepository.sumPendingForDriver(driver.id),
    ]);

    return {
      totalRides: allTime.rides,
      ridesToday: today.rides,
      totalEarnings: allTime.earnings,
      earningsToday: today.earnings,
      pendingCashCollection: pendingCash,
      averageRating: Number(driver.averageRating),
      totalRatings: driver.totalRatings,
    };
  }

  async list(params: DriverListParams): Promise<PaginatedData<IDriver>> {
    const result = await this.driverRepository.findMany(params);
    return toPaginated(result, params, toDriverModel);
  }

  async getById(id: string): Promise<IDriver> {
    const driver = await this.driverRepository.findById(id);
    if (!driver) throw AppError.notFound('Driver');
    return toDriverModel(driver);
  }

  async verify(id: string, dto: VerifyDriverDto): Promise<IDriver> {
    const driver = await this.driverRepository.findById(id);
    if (!driver) throw AppError.notFound('Driver');
    if (
      dto.status === VerificationStatus.REJECTED &&
      driver.availability?.status === AvailabilityStatus.ON_TRIP
    ) {
      throw AppError.conflict('This driver is on a trip. Try again after the ride is finished.');
    }

    const updated = await this.transactions.run(async (tx) => {
      if (dto.status === VerificationStatus.REJECTED) {
        await this.availabilityRepository.setStatus(id, AvailabilityStatus.OFFLINE, tx);
      }
      return this.driverRepository.update(
        id,
        {
          verificationStatus: dto.status,
          verificationNote: dto.note ?? null,
          verifiedAt: dto.status === VerificationStatus.VERIFIED ? new Date() : null,
        },
        tx,
      );
    });

    return toDriverModel(updated);
  }
}
