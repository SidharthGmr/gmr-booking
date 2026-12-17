import {
  CreateVehicleModel,
  DriverVehicleModel,
  FuelTypeEnum,
  UpdateDriverVehicleModel,
  ListResponseDto,
  UpdateVehicleModel,
  VehicleDto,
  VehicleFilterParams,
  VehicleListItemDto,
  VehicleOptionDto,
  VehicleStatusEnum,
} from "@cms/types";
import { FuelType, VehicleStatus } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ClientError from "../exceptions/client-error";
import ConflictError from "../exceptions/conflict-error";
import NotFoundError from "../exceptions/not-found-error";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { vehicleSelect } from "../repository/vehicle.repository";
import { IVehicleService } from "./interfaces/Ivehicle.service";

/** Plates are stored without separators and uppercased, so MH-12 AB 1234 matches MH12AB1234. */
const normaliseRegistration = (value: string): string => value.toUpperCase().replace(/[\s-]/g, '');

const toDate = (value: Date | string | null | undefined): Date | null => {
  if (value == null) return null;
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

@injectable()
export class VehicleService implements IVehicleService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) { }

  async create(model: CreateVehicleModel, actorUserId: string): Promise<VehicleDto> {
    const registrationNumber = normaliseRegistration(model.registrationNumber);

    if (await this.unitOfWork.Vehicle.registrationExists(registrationNumber)) {
      throw new ConflictError(`A cab with registration ${registrationNumber} is already on the fleet`);
    }

    await this.assertRelations(model.vehicleTypeId, model.driverId ?? null);

    return this.unitOfWork.transaction((transactionClient) =>
      transactionClient.vehicle.create({
        data: {
          registrationNumber,
          vehicleTypeId: model.vehicleTypeId,
          driverId: model.driverId ?? null,
          make: model.make ?? null,
          model: model.model ?? null,
          manufactureYear: model.manufactureYear ?? null,
          color: model.color ?? null,
          seatingCapacity: model.seatingCapacity ?? 4,
          fuelType: (model.fuelType ?? FuelTypeEnum.Petrol) as FuelType,
          insuranceExpiry: toDate(model.insuranceExpiry),
          fitnessExpiry: toDate(model.fitnessExpiry),
          permitExpiry: toDate(model.permitExpiry),
          pucExpiry: toDate(model.pucExpiry),
          odometerKm: model.odometerKm ?? null,
          imageUrl: model.imageUrl ?? null,
          status: (model.status ?? VehicleStatusEnum.Active) as VehicleStatus,
          notes: model.notes ?? null,
          createdById: actorUserId,
        },
        select: vehicleSelect,
      })
    );
  }

  async getAll(filters?: VehicleFilterParams): Promise<ListResponseDto<VehicleListItemDto>> {
    return this.unitOfWork.Vehicle.findAll(filters);
  }

  async getById(id: number): Promise<VehicleDto> {
    const vehicle = await this.unitOfWork.Vehicle.findById(id);
    if (!vehicle) throw new NotFoundError('Cab not found');
    return vehicle;
  }

  async getOptions(): Promise<VehicleOptionDto[]> {
    return this.unitOfWork.Vehicle.findOptions();
  }

  async update(id: number, model: UpdateVehicleModel, actorUserId: string): Promise<VehicleDto> {
    const existing = await this.unitOfWork.Vehicle.findById(id);
    if (!existing) throw new NotFoundError('Cab not found');

    const registrationNumber = model.registrationNumber !== undefined ? normaliseRegistration(model.registrationNumber) : undefined;

    if (registrationNumber !== undefined && (await this.unitOfWork.Vehicle.registrationExists(registrationNumber, id))) {
      throw new ConflictError(`A cab with registration ${registrationNumber} is already on the fleet`);
    }

    if (model.vehicleTypeId !== undefined || model.driverId !== undefined) {
      await this.assertRelations(model.vehicleTypeId ?? existing.vehicleTypeId, model.driverId !== undefined ? model.driverId : existing.driverId);
    }

    return this.unitOfWork.transaction((transactionClient) =>
      transactionClient.vehicle.update({
        where: { id },
        data: {
          ...(registrationNumber !== undefined && { registrationNumber }),
          ...(model.vehicleTypeId !== undefined && { vehicleTypeId: model.vehicleTypeId }),
          ...(model.driverId !== undefined && { driverId: model.driverId }),
          ...(model.make !== undefined && { make: model.make }),
          ...(model.model !== undefined && { model: model.model }),
          ...(model.manufactureYear !== undefined && { manufactureYear: model.manufactureYear }),
          ...(model.color !== undefined && { color: model.color }),
          ...(model.seatingCapacity !== undefined && { seatingCapacity: model.seatingCapacity }),
          ...(model.fuelType !== undefined && { fuelType: model.fuelType as FuelType }),
          ...(model.insuranceExpiry !== undefined && { insuranceExpiry: toDate(model.insuranceExpiry) }),
          ...(model.fitnessExpiry !== undefined && { fitnessExpiry: toDate(model.fitnessExpiry) }),
          ...(model.permitExpiry !== undefined && { permitExpiry: toDate(model.permitExpiry) }),
          ...(model.pucExpiry !== undefined && { pucExpiry: toDate(model.pucExpiry) }),
          ...(model.odometerKm !== undefined && { odometerKm: model.odometerKm }),
          ...(model.imageUrl !== undefined && { imageUrl: model.imageUrl }),
          ...(model.status !== undefined && { status: model.status as VehicleStatus }),
          ...(model.notes !== undefined && { notes: model.notes }),
          updatedById: actorUserId,
        },
        select: vehicleSelect,
      })
    );
  }

  /* ------------------------------------------------------- driver self-service */

  /** The cabs on one driver's own record, for their garage screen. */
  async getForDriverUser(userId: string): Promise<VehicleDto[]> {
    const driver = await this.requireDriver(userId);
    return this.unitOfWork.Vehicle.findByDriver(driver.id);
  }

  /**
   * A driver registering their own cab.
   *
   * `driverId` is always the caller and `status` is always ACTIVE pending nothing: what makes
   * the cab unusable for rides is the driver's own verification, which this does not touch.
   * A driver's first cab becomes their active vehicle automatically - most drivers have one
   * cab, and asking them to also "activate" it is a step that only exists to be forgotten.
   */
  async createForDriverUser(userId: string, model: DriverVehicleModel): Promise<VehicleDto> {
    const driver = await this.requireDriver(userId);

    const registrationNumber = normaliseRegistration(model.registrationNumber);
    if (await this.unitOfWork.Vehicle.registrationExists(registrationNumber)) {
      throw new ConflictError(`A cab with registration ${registrationNumber} is already on the fleet`);
    }
    await this.assertRelations(model.vehicleTypeId, null);

    const existing = await this.unitOfWork.Vehicle.findByDriver(driver.id);
    const isFirst = existing.length === 0;

    const row = await this.unitOfWork.transaction((transactionClient) =>
      transactionClient.vehicle.create({
        data: {
          registrationNumber,
          vehicleTypeId: model.vehicleTypeId,
          driverId: driver.id,
          make: model.make ?? null,
          model: model.model ?? null,
          manufactureYear: model.manufactureYear ?? null,
          color: model.color ?? null,
          seatingCapacity: model.seatingCapacity ?? 4,
          fuelType: (model.fuelType ?? FuelTypeEnum.Petrol) as FuelType,
          imageUrl: model.imageUrl ?? null,
          isActiveForDriver: isFirst,
          createdById: userId,
        },
        select: vehicleSelect,
      })
    );

    return row;
  }

  /** A driver editing their own cab. Refused on a cab that is not theirs. */
  async updateForDriverUser(userId: string, vehicleId: number, model: UpdateDriverVehicleModel): Promise<VehicleDto> {
    const driver = await this.requireDriver(userId);
    const vehicle = await this.requireOwnVehicle(driver.id, vehicleId);

    const registrationNumber = model.registrationNumber !== undefined ? normaliseRegistration(model.registrationNumber) : undefined;
    if (registrationNumber && registrationNumber !== vehicle.registrationNumber) {
      if (await this.unitOfWork.Vehicle.registrationExists(registrationNumber, vehicleId)) {
        throw new ConflictError(`A cab with registration ${registrationNumber} is already on the fleet`);
      }
    }
    if (model.vehicleTypeId !== undefined) await this.assertRelations(model.vehicleTypeId, null);

    return this.unitOfWork.transaction((transactionClient) =>
      transactionClient.vehicle.update({
        where: { id: vehicleId },
        data: {
          ...(registrationNumber !== undefined && { registrationNumber }),
          ...(model.vehicleTypeId !== undefined && { vehicleTypeId: model.vehicleTypeId }),
          ...(model.make !== undefined && { make: model.make }),
          ...(model.model !== undefined && { model: model.model }),
          ...(model.manufactureYear !== undefined && { manufactureYear: model.manufactureYear }),
          ...(model.color !== undefined && { color: model.color }),
          ...(model.seatingCapacity !== undefined && { seatingCapacity: model.seatingCapacity }),
          ...(model.fuelType !== undefined && { fuelType: model.fuelType as FuelType }),
          ...(model.imageUrl !== undefined && { imageUrl: model.imageUrl }),
          updatedById: userId,
        },
        select: vehicleSelect,
      })
    );
  }

  /**
   * A driver choosing which of their cabs they are driving today.
   *
   * Refused mid-ride: the ride was accepted on a specific plate, and the cab the customer
   * was told to look for must be the one that arrives.
   */
  async setActiveForDriverUser(userId: string, vehicleId: number): Promise<VehicleDto> {
    const driver = await this.requireDriver(userId);
    const vehicle = await this.requireOwnVehicle(driver.id, vehicleId);

    if (vehicle.status !== VehicleStatusEnum.Active) {
      throw new ConflictError('A cab in maintenance or retired cannot be your active vehicle');
    }

    const engaged = await this.unitOfWork.Booking.countEngagedForDriver(driver.id);
    if (engaged > 0) {
      throw new ConflictError('Finish your current ride before switching cabs');
    }

    return this.unitOfWork.Vehicle.setActiveForDriver(driver.id, vehicleId);
  }

  /** A driver removing their own cab. Soft delete, refused while it has open bookings. */
  async deleteForDriverUser(userId: string, vehicleId: number): Promise<VehicleDto> {
    const driver = await this.requireDriver(userId);
    await this.requireOwnVehicle(driver.id, vehicleId);

    const open = await this.unitOfWork.Vehicle.countActiveBookings(vehicleId);
    if (open > 0) {
      throw new ConflictError(`This cab is on ${open} open booking${open === 1 ? '' : 's'} and cannot be removed yet`);
    }

    return this.unitOfWork.Vehicle.delete(vehicleId, userId);
  }

  private async requireDriver(userId: string) {
    const driver = await this.unitOfWork.Driver.findByUserId(userId);
    if (!driver) throw new NotFoundError('No driver record is linked to this account');
    return driver;
  }

  private async requireOwnVehicle(driverId: number, vehicleId: number): Promise<VehicleDto> {
    const vehicle = await this.unitOfWork.Vehicle.findById(vehicleId);
    // 404 for a stranger's cab as well as a missing one: whose cabs exist is not public.
    if (!vehicle || vehicle.driverId !== driverId) throw new NotFoundError('Vehicle not found');
    return vehicle;
  }

  async delete(id: number, actorUserId: string): Promise<VehicleDto> {
    const existing = await this.unitOfWork.Vehicle.findById(id);
    if (!existing) throw new NotFoundError('Cab not found');

    const open = await this.unitOfWork.Vehicle.countActiveBookings(id);
    if (open > 0) {
      throw new ConflictError(`${existing.registrationNumber} still has ${open} open booking${open === 1 ? '' : 's'}. Reassign or close them first, or set the cab to Inactive.`);
    }

    return this.unitOfWork.Vehicle.delete(id, actorUserId);
  }

  /** A bad id would surface as an opaque FK error, so both are checked up front. */
  private async assertRelations(vehicleTypeId: number, driverId: number | null): Promise<void> {
    const [vehicleType, driver] = await Promise.all([
      this.unitOfWork.VehicleType.findById(vehicleTypeId),
      driverId != null ? this.unitOfWork.Driver.findById(driverId) : Promise.resolve(null),
    ]);

    if (!vehicleType) throw new ClientError(`Unknown cab class: ${vehicleTypeId}`);
    if (driverId != null && !driver) throw new ClientError(`Unknown driver: ${driverId}`);
  }
}
