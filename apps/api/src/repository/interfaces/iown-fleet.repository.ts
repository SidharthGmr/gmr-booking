import {
  CreateFleetBookingModel,
  CreateFleetCarModel,
  CreateFleetDriverModel,
  FleetBookingDto,
  FleetBookingFilterParams,
  FleetCarDto,
  FleetCarFilterParams,
  FleetDriverDto,
  FleetDriverFilterParams,
  ListResponseDto,
  ReturningEmptyDto,
  UpdateFleetCarModel,
  UpdateFleetDriverModel,
} from "@cms/types";
import { FleetBookingStatus, Prisma } from "@prisma/client";
import type { FleetClash } from "../own-fleet.repository";

export interface IFleetCarRepository {
  findAll(filters?: FleetCarFilterParams): Promise<ListResponseDto<FleetCarDto>>;
  findById(id: number): Promise<FleetCarDto | null>;
  registrationExists(registrationNumber: string, exceptId?: number): Promise<boolean>;
  create(model: CreateFleetCarModel, actorUserId: string | null, ownerId?: string | null): Promise<FleetCarDto>;
  update(id: number, model: UpdateFleetCarModel, actorUserId: string | null): Promise<FleetCarDto>;
  /** Soft delete; the service refuses it outright once the car has carried anyone. */
  delete(id: number, actorUserId: string | null): Promise<FleetCarDto>;
  countBookings(carId: number): Promise<number>;
  /** Rentals still holding this car - what stops it being taken out of service. */
  countUpcomingBookings(carId: number): Promise<number>;
}

export interface IFleetDriverRepository {
  findAll(filters?: FleetDriverFilterParams): Promise<ListResponseDto<FleetDriverDto>>;
  findById(id: number): Promise<FleetDriverDto | null>;
  phoneExists(phone: string, exceptId?: number): Promise<boolean>;
  licenceExists(licenseNumber: string, exceptId?: number): Promise<boolean>;
  create(model: CreateFleetDriverModel, actorUserId: string | null, ownerId?: string | null): Promise<FleetDriverDto>;
  update(id: number, model: UpdateFleetDriverModel, actorUserId: string | null): Promise<FleetDriverDto>;
  delete(id: number, actorUserId: string | null): Promise<FleetDriverDto>;
  countBookings(driverId: number): Promise<number>;
  countUpcomingBookings(driverId: number): Promise<number>;
}

export interface IFleetBookingRepository {
  findAll(filters?: FleetBookingFilterParams): Promise<ListResponseDto<FleetBookingDto>>;
  findById(id: number): Promise<FleetBookingDto | null>;
  /** The lookup a trip link does. The token is the only credential it has. */
  findByToken(tripToken: string): Promise<FleetBookingDto | null>;
  findForDay(day: Date, ownerId?: string): Promise<FleetBookingDto[]>;
  /** Whether the car or the driver is already taken for a window. */
  findClash(carId: number, driverId: number, slotStart: Date, slotEnd: Date, exceptId?: number): Promise<FleetClash | null>;
  /** Re-checks the clash under a row lock and writes, so two tills cannot both win. */
  createWithLock(
    data: {
      reference: string;
      tripToken: string;
      carId: number;
      driverId: number;
      customerName: string;
      customerPhone: string;
      fromAddress: string;
      fromLatitude: number | null;
      fromLongitude: number | null;
      toAddress: string;
      toLatitude: number | null;
      toLongitude: number | null;
      tripType: string;
      bookingDate: Date;
      isFullDay: boolean;
      slotStart: Date;
      slotEnd: Date;
      returnAt: Date | null;
      price: number;
      advanceAmount: number | null;
      /** The trip whose empty return this fills; linked in the same transaction. */
      returnForBookingId: number | null;
    },
    actorUserId: string | null
  ): Promise<{ booking: FleetBookingDto } | { clash: FleetClash } | { returnTaken: true }>;
  /** Moves a rental under the same row locks the create path uses. */
  updateWithLock(
    id: number,
    target: { carId: number; driverId: number; slotStart: Date; slotEnd: Date },
    data: Prisma.FleetBookingUpdateInput
  ): Promise<{ booking: FleetBookingDto } | { clash: FleetClash }>;
  update(id: number, data: Prisma.FleetBookingUpdateInput): Promise<FleetBookingDto>;
  /** Conditional move: true only when this caller is the one that changed it. */
  changeStatus(id: number, from: FleetBookingStatus[], data: Prisma.FleetBookingUpdateManyMutationInput): Promise<boolean>;
  detachReturnLeg(returnBookingId: number): Promise<void>;
  findReturningEmpty(): Promise<ReturningEmptyDto[]>;
  countForDay(day: Date): Promise<number>;
  referenceExists(reference: string): Promise<boolean>;
}
