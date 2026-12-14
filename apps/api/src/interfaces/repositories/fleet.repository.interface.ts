import { AdminAlert, FleetBookingStatus, Prisma } from '@prisma/client';
import { FleetBookingListParams, FleetCarListParams, FleetDriverListParams } from '@taxi/shared';
import { DbClient } from '../../database/prisma';
import {
  FleetBookingWithRelations,
  FleetCarWithRelations,
  FleetDriverWithRelations,
} from '../../database/prisma.includes';
import { FindManyResult } from '../common/paginated.interface';

/** Bookings in these states hold the car and the driver. */
export const BLOCKING_FLEET_STATUSES: FleetBookingStatus[] = ['CONFIRMED', 'ONGOING'];

export interface IFleetDriverRepository {
  findById(id: string, tx?: DbClient): Promise<FleetDriverWithRelations | null>;
  /** `agentId` limits the list to one agent's drivers (undefined = everyone's). */
  findMany(
    params: FleetDriverListParams,
    agentId?: string,
  ): Promise<FindManyResult<FleetDriverWithRelations>>;
  create(data: Prisma.FleetDriverUncheckedCreateInput): Promise<FleetDriverWithRelations>;
  update(id: string, data: Prisma.FleetDriverUpdateInput): Promise<FleetDriverWithRelations>;
  delete(id: string): Promise<void>;
  /** Row lock (inside a transaction) so concurrent bookings for one driver are serialised. */
  lock(id: string, tx: DbClient): Promise<void>;
}

export interface IFleetCarRepository {
  findById(id: string, tx?: DbClient): Promise<FleetCarWithRelations | null>;
  /** `agentId` limits the list to one agent's cars (undefined = everyone's). */
  findMany(
    params: FleetCarListParams,
    agentId?: string,
  ): Promise<FindManyResult<FleetCarWithRelations>>;
  /** Active cars plus any (inactive) car listed in `alsoInclude`, optionally one agent's only. */
  findForSchedule(alsoInclude: string[], agentId?: string): Promise<FleetCarWithRelations[]>;
  create(data: Prisma.FleetCarUncheckedCreateInput): Promise<FleetCarWithRelations>;
  update(id: string, data: Prisma.FleetCarUncheckedUpdateInput): Promise<FleetCarWithRelations>;
  delete(id: string): Promise<void>;
  /** Row lock (inside a transaction) so concurrent bookings for one car are serialised. */
  lock(id: string, tx: DbClient): Promise<void>;
}

export interface FleetBookingResourceFilter {
  carId?: string;
  driverId?: string;
}

export interface IFleetBookingRepository {
  findById(id: string, tx?: DbClient): Promise<FleetBookingWithRelations | null>;
  findByToken(token: string): Promise<FleetBookingWithRelations | null>;
  /** `agentId` limits the list to one agent's bookings (undefined = everyone's). */
  findMany(
    params: FleetBookingListParams,
    agentId?: string,
  ): Promise<FindManyResult<FleetBookingWithRelations>>;
  /** Non-cancelled bookings on `date`, for the day schedule; optionally one agent's only. */
  findForDate(date: Date, agentId?: string): Promise<FleetBookingWithRelations[]>;
  /** CONFIRMED / ONGOING bookings holding the car or driver on `date`. */
  findBlocking(
    filter: FleetBookingResourceFilter,
    date: Date,
    excludeId: string | undefined,
    tx?: DbClient,
  ): Promise<FleetBookingWithRelations[]>;
  /** CONFIRMED / ONGOING bookings on or after `fromDate`. */
  countUpcoming(filter: FleetBookingResourceFilter, fromDate: Date): Promise<number>;
  /** All bookings, any status. */
  countAll(filter: FleetBookingResourceFilter): Promise<number>;
  create(
    data: Prisma.FleetBookingUncheckedCreateInput,
    tx?: DbClient,
  ): Promise<FleetBookingWithRelations>;
  update(
    id: string,
    data: Prisma.FleetBookingUncheckedUpdateInput,
    tx?: DbClient,
  ): Promise<FleetBookingWithRelations>;
  existsByNumber(bookingNumber: string, tx?: DbClient): Promise<boolean>;
}

export interface IAdminAlertRepository {
  findRecent(unreadOnly: boolean, limit: number): Promise<AdminAlert[]>;
  countUnread(): Promise<number>;
  create(data: Prisma.AdminAlertUncheckedCreateInput, tx?: DbClient): Promise<AdminAlert>;
  markRead(id: string): Promise<AdminAlert>;
  markAllRead(): Promise<number>;
  /** Marks a booking's alerts read (e.g. once its return leg is handled). */
  markReadForBooking(fleetBookingId: string, tx?: DbClient): Promise<void>;
}
