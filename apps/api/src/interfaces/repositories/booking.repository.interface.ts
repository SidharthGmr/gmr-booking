import { Prisma } from '@prisma/client';
import { BookingListParams } from '@taxi/shared';
import { BookingWithRelations } from '../../database/prisma.includes';
import { DbClient } from '../../database/prisma';
import { FindManyResult } from '../common/paginated.interface';

export interface BookingScope {
  customerId?: string;
  driverId?: string;
}

export interface IBookingRepository {
  create(data: Prisma.BookingUncheckedCreateInput, tx?: DbClient): Promise<BookingWithRelations>;
  findById(id: string, tx?: DbClient): Promise<BookingWithRelations | null>;
  findMany(
    params: BookingListParams,
    scope?: BookingScope,
  ): Promise<FindManyResult<BookingWithRelations>>;
  findActiveForCustomer(customerId: string): Promise<BookingWithRelations | null>;
  findActiveForDriver(driverId: string): Promise<BookingWithRelations | null>;
  /** Open REQUESTED rides newer than `since` that this driver hasn't rejected. */
  findOpenRequests(driverId: string, since: Date, limit: number): Promise<BookingWithRelations[]>;
  /**
   * Atomically assigns a driver if the ride is still unassigned.
   * Returns false when another driver won the race.
   */
  assignDriver(
    id: string,
    driverId: string,
    vehicleId: string,
    tx?: DbClient,
  ): Promise<boolean>;
  update(
    id: string,
    data: Prisma.BookingUncheckedUpdateInput,
    tx?: DbClient,
  ): Promise<BookingWithRelations>;
  /** Cancels REQUESTED rides older than `cutoff`; returns how many were expired. */
  expireStaleRequests(cutoff: Date): Promise<number>;
  addRejection(bookingId: string, driverId: string): Promise<void>;
  /** Sum of final fares and count of completed rides for a driver since a date. */
  getDriverEarnings(driverId: string, since?: Date): Promise<{ rides: number; earnings: number }>;
}
