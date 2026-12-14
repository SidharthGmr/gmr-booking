import {
  calculateFare,
  CreateFareRuleDto,
  estimateDurationMinutes,
  FareEstimateDto,
  FareEstimateRequestDto,
  FareRuleListParams,
  haversineDistanceKm,
  IFareRule,
  MAX_TRIP_DISTANCE_KM,
  MIN_TRIP_DISTANCE_KM,
  PaginatedData,
  roundTo2,
  UpdateFareRuleDto,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { ITransactionManager } from '../interfaces/common/transaction-manager.interface';
import { IFareRuleRepository } from '../interfaces/repositories';
import { IFareService } from '../interfaces/services';
import { toFareRuleModel } from '../mappers/fare-rule.mapper';
import { AppError } from '../utils/app-error';
import { toPaginated } from '../utils/pagination';

@injectable()
export class FareService implements IFareService {
  constructor(
    @inject(TYPES.FareRuleRepository) private readonly fareRuleRepository: IFareRuleRepository,
    @inject(TYPES.TransactionManager) private readonly transactions: ITransactionManager,
  ) {}

  async getActive(): Promise<IFareRule> {
    const rule = await this.fareRuleRepository.findActive();
    if (!rule) {
      throw AppError.unprocessable(
        'Ride pricing is not configured yet. Please try again later.',
      );
    }
    return toFareRuleModel(rule);
  }

  async estimate(dto: FareEstimateRequestDto): Promise<FareEstimateDto> {
    const rule = await this.getActive();
    const distanceKm = roundTo2(haversineDistanceKm(dto.pickup, dto.dropoff));

    if (distanceKm < MIN_TRIP_DISTANCE_KM) {
      throw AppError.badRequest('Pickup and drop-off are too close together');
    }
    if (distanceKm > MAX_TRIP_DISTANCE_KM) {
      throw AppError.badRequest(`Trips longer than ${MAX_TRIP_DISTANCE_KM} km are not supported`);
    }

    const { distanceFare, estimatedFare } = calculateFare(distanceKm, rule);
    return {
      fareRuleId: rule.id,
      distanceKm,
      estimatedDurationMin: estimateDurationMinutes(distanceKm),
      baseFare: rule.baseFare,
      perKmRate: rule.perKmRate,
      minimumFare: rule.minimumFare,
      distanceFare,
      estimatedFare,
    };
  }

  async list(params: FareRuleListParams): Promise<PaginatedData<IFareRule>> {
    const result = await this.fareRuleRepository.findMany(params);
    return toPaginated(result, params, toFareRuleModel);
  }

  async getById(id: string): Promise<IFareRule> {
    const rule = await this.fareRuleRepository.findById(id);
    if (!rule) throw AppError.notFound('Fare rule');
    return toFareRuleModel(rule);
  }

  async create(dto: CreateFareRuleDto): Promise<IFareRule> {
    const { isActive = false, ...data } = dto;
    const rule = await this.transactions.run(async (tx) => {
      if (isActive) await this.fareRuleRepository.deactivateAll(tx);
      return this.fareRuleRepository.create({ ...data, isActive }, tx);
    });
    return toFareRuleModel(rule);
  }

  async update(id: string, dto: UpdateFareRuleDto): Promise<IFareRule> {
    await this.getById(id);
    const rule = await this.fareRuleRepository.update(id, dto);
    return toFareRuleModel(rule);
  }

  async activate(id: string): Promise<IFareRule> {
    await this.getById(id);
    const rule = await this.transactions.run(async (tx) => {
      await this.fareRuleRepository.deactivateAll(tx);
      return this.fareRuleRepository.update(id, { isActive: true }, tx);
    });
    return toFareRuleModel(rule);
  }

  async remove(id: string): Promise<void> {
    const rule = await this.getById(id);
    if (rule.isActive) {
      throw AppError.conflict('Activate another fare rule before deleting the active one');
    }
    // Bookings keep their own fare snapshot, so the FK is simply set to NULL.
    await this.fareRuleRepository.delete(id);
  }
}
