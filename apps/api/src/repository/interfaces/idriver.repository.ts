import { DriverAvailabilityDto, DriverDto, DriverFilterParams, DriverListItemDto, DriverOptionDto, ListResponseDto } from "@cms/types";
import { Prisma } from "@prisma/client";
import prisma from "../../config/prisma";

export interface IDriverRepository {
  findAll(filters?: DriverFilterParams): Promise<ListResponseDto<DriverListItemDto>>;
  findById(id: number, includeDeleted?: boolean): Promise<DriverDto | null>;
  /** The slim list the booking form's driver picker reads. */
  findOptions(): Promise<DriverOptionDto[]>;
  /** True when another driver already holds this phone number. */
  phoneExists(phone: string, exceptId?: number): Promise<boolean>;
  /** True when another driver already holds this licence number. */
  licenseExists(licenseNumber: string, exceptId?: number): Promise<boolean>;
  delete(id: number, userId: string): Promise<DriverDto>;
  /** Bookings still open for this driver; blocks a delete that would strand a trip. */
  countActiveBookings(id: number): Promise<number>;
  /** The driver record behind a signed-in account, if that account drives. */
  findByUserId(userId: string): Promise<DriverDto | null>;
  /** Approved, available drivers with an active cab of this class - a ride-request notification's audience. */
  findNotifiableUserIds(vehicleTypeId: number): Promise<string[]>;
  /** Reads the availability row, creating it on first touch. */
  getAvailability(driverId: number): Promise<DriverAvailabilityDto>;
  setAvailability(driverId: number, patch: { isOnline?: boolean; isAvailable?: boolean }): Promise<DriverAvailabilityDto>;
  /** Recomputes the stored rating and review count from this driver's reviews. */
  recalculateRating(driverId: number, client?: Prisma.TransactionClient | typeof prisma): Promise<void>;
}
