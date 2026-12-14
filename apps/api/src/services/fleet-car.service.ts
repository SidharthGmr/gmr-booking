import {
  CreateFleetCarDto,
  FleetCarListParams,
  IFleetCar,
  PaginatedData,
  toFleetDate,
  UpdateFleetCarDto,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { FleetCarWithRelations } from '../database/prisma.includes';
import { AuthUser } from '../interfaces/common/auth-user.interface';
import {
  IFleetBookingRepository,
  IFleetCarRepository,
  IFleetDriverRepository,
} from '../interfaces/repositories';
import { IFleetCarService } from '../interfaces/services';
import { toFleetCarModel } from '../mappers/fleet.mapper';
import { AppError } from '../utils/app-error';
import { fleetOwnerOf, fleetScopeOf, inFleetScope } from '../utils/fleet-scope';
import { toPaginated } from '../utils/pagination';

const normalisePlate = (plate: string) => plate.toUpperCase().replace(/\s+/g, '');

@injectable()
export class FleetCarService implements IFleetCarService {
  constructor(
    @inject(TYPES.FleetCarRepository) private readonly cars: IFleetCarRepository,
    @inject(TYPES.FleetDriverRepository) private readonly drivers: IFleetDriverRepository,
    @inject(TYPES.FleetBookingRepository) private readonly bookings: IFleetBookingRepository,
  ) {}

  async list(actor: AuthUser, params: FleetCarListParams): Promise<PaginatedData<IFleetCar>> {
    return toPaginated(
      await this.cars.findMany(params, fleetScopeOf(actor)),
      params,
      toFleetCarModel,
    );
  }

  async getById(actor: AuthUser, id: string): Promise<IFleetCar> {
    return toFleetCarModel(await this.findOwned(actor, id));
  }

  async create(actor: AuthUser, dto: CreateFleetCarDto): Promise<IFleetCar> {
    const owner = fleetOwnerOf(actor);
    if (dto.defaultDriverId) await this.assertDriverUsable(dto.defaultDriverId, owner);
    const car = await this.cars.create({
      make: dto.make,
      model: dto.model,
      year: dto.year,
      color: dto.color,
      plateNumber: normalisePlate(dto.plateNumber),
      type: dto.type,
      seats: dto.seats,
      isActive: dto.isActive ?? true,
      defaultDriverId: dto.defaultDriverId ?? null,
      agentId: owner,
    });
    return toFleetCarModel(car);
  }

  async update(actor: AuthUser, id: string, dto: UpdateFleetCarDto): Promise<IFleetCar> {
    const existing = await this.findOwned(actor, id);

    // The default driver must belong to the same fleet as the car itself.
    if (dto.defaultDriverId) await this.assertDriverUsable(dto.defaultDriverId, existing.agentId);

    if (dto.isActive === false && existing.isActive) {
      const today = new Date(toFleetDate(new Date()));
      const upcoming = await this.bookings.countUpcoming({ carId: id }, today);
      if (upcoming > 0) {
        throw AppError.conflict(
          `Cannot deactivate this car: it has ${upcoming} upcoming booking(s). ` +
            'Cancel or move them first.',
        );
      }
    }

    const car = await this.cars.update(id, {
      make: dto.make,
      model: dto.model,
      year: dto.year,
      color: dto.color,
      plateNumber: dto.plateNumber ? normalisePlate(dto.plateNumber) : undefined,
      type: dto.type,
      seats: dto.seats,
      isActive: dto.isActive,
      defaultDriverId: dto.defaultDriverId,
    });
    return toFleetCarModel(car);
  }

  async remove(actor: AuthUser, id: string): Promise<void> {
    await this.findOwned(actor, id);
    if ((await this.bookings.countAll({ carId: id })) > 0) {
      throw AppError.conflict(
        'This car has booking history and cannot be deleted. Mark it inactive instead.',
      );
    }
    await this.cars.delete(id);
  }

  /** A car outside the actor's scope is indistinguishable from a missing one. */
  private async findOwned(actor: AuthUser, id: string): Promise<FleetCarWithRelations> {
    const car = await this.cars.findById(id);
    if (!car || !inFleetScope(actor, car.agentId)) throw AppError.notFound('Fleet car');
    return car;
  }

  private async assertDriverUsable(driverId: string, ownerAgentId: string | null) {
    const driver = await this.drivers.findById(driverId);
    if (!driver || driver.agentId !== ownerAgentId) {
      throw AppError.badRequest('Selected default driver does not exist');
    }
    if (!driver.isActive) throw AppError.badRequest(`${driver.name} is inactive`);
  }
}
