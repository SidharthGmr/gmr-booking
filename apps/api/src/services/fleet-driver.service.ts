import {
  CreateFleetDriverDto,
  FleetDriverListParams,
  IFleetDriver,
  PaginatedData,
  toFleetDate,
  UpdateFleetDriverDto,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { FleetDriverWithRelations } from '../database/prisma.includes';
import { AuthUser } from '../interfaces/common/auth-user.interface';
import { IFleetBookingRepository, IFleetDriverRepository } from '../interfaces/repositories';
import { IFleetDriverService } from '../interfaces/services';
import { toFleetDriverModel } from '../mappers/fleet.mapper';
import { AppError } from '../utils/app-error';
import { fleetOwnerOf, fleetScopeOf, inFleetScope } from '../utils/fleet-scope';
import { toPaginated } from '../utils/pagination';

const toDateOrNull = (value: string | null | undefined) =>
  value === undefined ? undefined : value === null ? null : new Date(value);

@injectable()
export class FleetDriverService implements IFleetDriverService {
  constructor(
    @inject(TYPES.FleetDriverRepository) private readonly drivers: IFleetDriverRepository,
    @inject(TYPES.FleetBookingRepository) private readonly bookings: IFleetBookingRepository,
  ) {}

  async list(actor: AuthUser, params: FleetDriverListParams): Promise<PaginatedData<IFleetDriver>> {
    return toPaginated(
      await this.drivers.findMany(params, fleetScopeOf(actor)),
      params,
      toFleetDriverModel,
    );
  }

  async getById(actor: AuthUser, id: string): Promise<IFleetDriver> {
    return toFleetDriverModel(await this.findOwned(actor, id));
  }

  async create(actor: AuthUser, dto: CreateFleetDriverDto): Promise<IFleetDriver> {
    const driver = await this.drivers.create({
      name: dto.name,
      phone: dto.phone,
      licenseNumber: dto.licenseNumber,
      licenseExpiry: toDateOrNull(dto.licenseExpiry),
      isActive: dto.isActive ?? true,
      notes: dto.notes ?? null,
      agentId: fleetOwnerOf(actor),
    });
    return toFleetDriverModel(driver);
  }

  async update(actor: AuthUser, id: string, dto: UpdateFleetDriverDto): Promise<IFleetDriver> {
    const existing = await this.findOwned(actor, id);

    if (dto.isActive === false && existing.isActive) {
      await this.assertNoUpcomingBookings(id, 'deactivate');
    }

    const driver = await this.drivers.update(id, {
      name: dto.name,
      phone: dto.phone,
      licenseNumber: dto.licenseNumber,
      licenseExpiry: toDateOrNull(dto.licenseExpiry),
      isActive: dto.isActive,
      notes: dto.notes,
    });
    return toFleetDriverModel(driver);
  }

  async remove(actor: AuthUser, id: string): Promise<void> {
    await this.findOwned(actor, id);
    if ((await this.bookings.countAll({ driverId: id })) > 0) {
      throw AppError.conflict(
        'This driver has booking history and cannot be deleted. Mark them inactive instead.',
      );
    }
    await this.drivers.delete(id);
  }

  /** A driver outside the actor's scope is indistinguishable from a missing one. */
  private async findOwned(actor: AuthUser, id: string): Promise<FleetDriverWithRelations> {
    const driver = await this.drivers.findById(id);
    if (!driver || !inFleetScope(actor, driver.agentId)) throw AppError.notFound('Fleet driver');
    return driver;
  }

  private async assertNoUpcomingBookings(driverId: string, action: string) {
    const today = new Date(toFleetDate(new Date()));
    const upcoming = await this.bookings.countUpcoming({ driverId }, today);
    if (upcoming > 0) {
      throw AppError.conflict(
        `Cannot ${action} this driver: ${upcoming} upcoming booking(s) are assigned to them. ` +
          'Reassign or cancel them first.',
      );
    }
  }
}
