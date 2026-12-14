import {
  AvailabilityStatus,
  CreateVehicleDto,
  IVehicle,
  PaginatedData,
  UpdateVehicleDto,
  UserRole,
  VehicleListParams,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { AuthUser } from '../interfaces/common/auth-user.interface';
import { ITransactionManager } from '../interfaces/common/transaction-manager.interface';
import { IVehicleRepository } from '../interfaces/repositories';
import { IDriverService, IVehicleService } from '../interfaces/services';
import { toVehicleModel } from '../mappers/vehicle.mapper';
import { AppError } from '../utils/app-error';
import { toPaginated } from '../utils/pagination';

const normalizePlate = (plate: string) => plate.replace(/\s+/g, '').toUpperCase();

@injectable()
export class VehicleService implements IVehicleService {
  constructor(
    @inject(TYPES.VehicleRepository) private readonly vehicleRepository: IVehicleRepository,
    @inject(TYPES.DriverService) private readonly driverService: IDriverService,
    @inject(TYPES.TransactionManager) private readonly transactions: ITransactionManager,
  ) {}

  async listMine(userId: string): Promise<IVehicle[]> {
    const driver = await this.driverService.getEntityByUserId(userId);
    const vehicles = await this.vehicleRepository.findByDriverId(driver.id);
    return vehicles.map(toVehicleModel);
  }

  async create(userId: string, dto: CreateVehicleDto): Promise<IVehicle> {
    const driver = await this.driverService.getEntityByUserId(userId);
    const plateNumber = normalizePlate(dto.plateNumber);
    await this.assertPlateAvailable(plateNumber);

    // The first vehicle a driver adds becomes their active vehicle automatically.
    const isFirst = (await this.vehicleRepository.countByDriverId(driver.id)) === 0;
    const vehicle = await this.vehicleRepository.create({
      ...dto,
      plateNumber,
      driverId: driver.id,
      isActive: isFirst,
    });
    return toVehicleModel(vehicle);
  }

  async update(actor: AuthUser, id: string, dto: UpdateVehicleDto): Promise<IVehicle> {
    const vehicle = await this.getOwnedVehicle(actor, id);
    const plateNumber = dto.plateNumber ? normalizePlate(dto.plateNumber) : undefined;
    if (plateNumber && plateNumber !== vehicle.plateNumber) {
      await this.assertPlateAvailable(plateNumber);
    }
    const updated = await this.vehicleRepository.update(id, { ...dto, plateNumber });
    return toVehicleModel(updated);
  }

  async activate(userId: string, id: string): Promise<IVehicle> {
    const driver = await this.driverService.getEntityByUserId(userId);
    const vehicle = await this.vehicleRepository.findById(id);
    if (!vehicle || vehicle.driverId !== driver.id) throw AppError.notFound('Vehicle');
    if (driver.availability?.status === AvailabilityStatus.ON_TRIP) {
      throw AppError.conflict('You cannot switch vehicles during a trip');
    }

    const activated = await this.transactions.run(async (tx) => {
      await this.vehicleRepository.deactivateAllForDriver(driver.id, tx);
      return this.vehicleRepository.update(id, { isActive: true }, tx);
    });
    return toVehicleModel(activated);
  }

  async remove(actor: AuthUser, id: string): Promise<void> {
    const vehicle = await this.getOwnedVehicle(actor, id);
    if (vehicle.isActive && actor.role === UserRole.DRIVER) {
      const driver = await this.driverService.getEntityByUserId(actor.id);
      if (driver.availability?.status !== AvailabilityStatus.OFFLINE) {
        throw AppError.conflict('Go offline before removing your active vehicle');
      }
    }
    await this.vehicleRepository.delete(id);
  }

  async list(params: VehicleListParams): Promise<PaginatedData<IVehicle>> {
    const result = await this.vehicleRepository.findMany(params);
    return toPaginated(result, params, (v) => ({ ...toVehicleModel(v), driverName: v.driverName }));
  }

  /** Admins can manage any vehicle; drivers only their own. */
  private async getOwnedVehicle(actor: AuthUser, id: string) {
    const vehicle = await this.vehicleRepository.findById(id);
    if (!vehicle) throw AppError.notFound('Vehicle');
    if (actor.role === UserRole.ADMIN) return vehicle;

    const driver = await this.driverService.getEntityByUserId(actor.id);
    if (vehicle.driverId !== driver.id) throw AppError.notFound('Vehicle');
    return vehicle;
  }

  private async assertPlateAvailable(plateNumber: string) {
    if (await this.vehicleRepository.findByPlateNumber(plateNumber)) {
      throw AppError.conflict(`A vehicle with plate number ${plateNumber} is already registered`);
    }
  }
}
