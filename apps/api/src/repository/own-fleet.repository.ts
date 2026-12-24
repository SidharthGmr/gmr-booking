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
  FLEET_BLOCKING_STATUSES,
  ListResponseDto,
  ReturningEmptyDto,
  UpdateFleetCarModel,
  UpdateFleetDriverModel,
} from "@cms/types";
import { FleetBookingStatus, Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import { toNumber } from "../utils/decimal.util";
import {
  IFleetBookingRepository,
  IFleetCarRepository,
  IFleetDriverRepository,
} from "./interfaces/iown-fleet.repository";

/* ------------------------------------------------------------------- shapes */

export const fleetCarSelect = {
  id: true,
  registrationNumber: true,
  make: true,
  model: true,
  manufactureYear: true,
  color: true,
  seatingCapacity: true,
  vehicleTypeId: true,
  defaultDriverId: true,
  isActive: true,
  notes: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  vehicleType: { select: { name: true } },
  defaultDriver: { select: { name: true } },
} satisfies Prisma.FleetCarSelect;

type FleetCarRow = Prisma.FleetCarGetPayload<{ select: typeof fleetCarSelect }>;

export const toFleetCarDto = (row: FleetCarRow): FleetCarDto => {
  const { vehicleType, defaultDriver, ...rest } = row;
  return { ...rest, vehicleTypeName: vehicleType?.name ?? null, defaultDriverName: defaultDriver?.name ?? null };
};

export const fleetDriverSelect = {
  id: true,
  name: true,
  phone: true,
  licenseNumber: true,
  licenseExpiry: true,
  isActive: true,
  notes: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { defaultForCars: true } },
} satisfies Prisma.FleetDriverSelect;

type FleetDriverRow = Prisma.FleetDriverGetPayload<{ select: typeof fleetDriverSelect }>;

export const toFleetDriverDto = (row: FleetDriverRow): FleetDriverDto => {
  const { _count, ...rest } = row;
  return {
    ...rest,
    // Worked out here rather than in each screen, so "expired" means the same thing
    // on the list, on the booking form and in the service's own guard.
    isLicenceExpired: rest.licenseExpiry != null && rest.licenseExpiry.getTime() < Date.now(),
    defaultForCarCount: _count.defaultForCars,
  };
};

export const fleetBookingSelect = {
  id: true,
  reference: true,
  status: true,
  tripType: true,
  carId: true,
  driverId: true,
  customerName: true,
  customerPhone: true,
  fromAddress: true,
  fromLatitude: true,
  fromLongitude: true,
  toAddress: true,
  toLatitude: true,
  toLongitude: true,
  bookingDate: true,
  isFullDay: true,
  slotStart: true,
  slotEnd: true,
  returnAt: true,
  price: true,
  startedAt: true,
  droppedAt: true,
  completedAt: true,
  cancelledAt: true,
  cancellationReason: true,
  returningEmptyAt: true,
  backAtBaseAt: true,
  returnBookingId: true,
  advanceAmount: true,
  tripToken: true,
  createdAt: true,
  updatedAt: true,
  car: { select: { registrationNumber: true, make: true, model: true, ownerId: true } },
  driver: { select: { name: true, phone: true } },
  returnBooking: { select: { reference: true } },
} satisfies Prisma.FleetBookingSelect;

type FleetBookingRow = Prisma.FleetBookingGetPayload<{ select: typeof fleetBookingSelect }>;

const carLabel = (car: { registrationNumber: string; make: string | null; model: string | null }): string =>
  [car.make, car.model].filter(Boolean).join(' ') || car.registrationNumber;

export const toFleetBookingDto = (row: FleetBookingRow): FleetBookingDto => {
  const { car, driver, returnBooking, carId, driverId, ...rest } = row;
  const price = toNumber(rest.price);
  // Prisma hands Decimals back as Decimal objects, so every money and coordinate column is
  // converted here rather than at each call site.
  const advanceAmount = rest.advanceAmount == null ? null : toNumber(rest.advanceAmount);
  return {
    ...rest,
    // A rental belongs to whoever owns the car it holds.
    ownerId: car.ownerId,
    price,
    advanceAmount,
    // Derived, never stored: a stored total and a stored balance can drift apart.
    balanceAmount: Math.max(0, Number((price - (advanceAmount ?? 0)).toFixed(2))),
    fromLatitude: rest.fromLatitude == null ? null : toNumber(rest.fromLatitude),
    fromLongitude: rest.fromLongitude == null ? null : toNumber(rest.fromLongitude),
    toLatitude: rest.toLatitude == null ? null : toNumber(rest.toLatitude),
    toLongitude: rest.toLongitude == null ? null : toNumber(rest.toLongitude),
    car: {
      carId,
      registrationNumber: car.registrationNumber,
      carLabel: carLabel(car),
      driverId,
      driverName: driver.name,
      driverPhone: driver.phone,
    },
    returnBookingReference: returnBooking?.reference ?? null,
  };
};

/** The token a trip link carries. Never derived from the booking - it has to be unguessable. */
export const newTripToken = (): string => require('crypto').randomBytes(24).toString('base64url');

/* ---------------------------------------------------------------------- cars */

export class FleetCarRepository implements IFleetCarRepository {
  async findAll(filters?: FleetCarFilterParams): Promise<ListResponseDto<FleetCarDto>> {
    const where: Prisma.FleetCarWhereInput = { deletedAt: null };
    if (filters?.vehicleTypeId != null) where.vehicleTypeId = filters.vehicleTypeId;
    if (filters?.isActive != null) where.isActive = filters.isActive;
    if (filters?.ownerId) where.ownerId = filters.ownerId;
    if (filters?.search) {
      where.OR = [
        { registrationNumber: { contains: filters.search, mode: 'insensitive' } },
        { make: { contains: filters.search, mode: 'insensitive' } },
        { model: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const [rows, totalRecord] = await Promise.all([
      prisma.fleetCar.findMany({
        where,
        orderBy: [{ isActive: 'desc' }, { registrationNumber: 'asc' }],
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: fleetCarSelect,
      }),
      prisma.fleetCar.count({ where }),
    ]);

    return { totalRecord, data: rows.map(toFleetCarDto) };
  }

  async findById(id: number): Promise<FleetCarDto | null> {
    const row = await prisma.fleetCar.findFirst({ where: { id, deletedAt: null }, select: fleetCarSelect });
    return row ? toFleetCarDto(row) : null;
  }

  async registrationExists(registrationNumber: string, exceptId?: number): Promise<boolean> {
    const row = await prisma.fleetCar.findFirst({
      where: { registrationNumber, deletedAt: null, ...(exceptId ? { id: { not: exceptId } } : {}) },
      select: { id: true },
    });
    return row != null;
  }

  async create(model: CreateFleetCarModel, actorUserId: string | null, ownerId: string | null = null): Promise<FleetCarDto> {
    const row = await prisma.fleetCar.create({
      data: {
        ownerId,
        registrationNumber: model.registrationNumber,
        make: model.make ?? null,
        model: model.model ?? null,
        manufactureYear: model.manufactureYear ?? null,
        color: model.color ?? null,
        seatingCapacity: model.seatingCapacity ?? 4,
        vehicleTypeId: model.vehicleTypeId ?? null,
        defaultDriverId: model.defaultDriverId ?? null,
        isActive: model.isActive ?? true,
        notes: model.notes ?? null,
        createdById: actorUserId,
      },
      select: fleetCarSelect,
    });
    return toFleetCarDto(row);
  }

  async update(id: number, model: UpdateFleetCarModel, actorUserId: string | null): Promise<FleetCarDto> {
    const row = await prisma.fleetCar.update({
      where: { id },
      data: {
        ...(model.registrationNumber !== undefined && { registrationNumber: model.registrationNumber }),
        ...(model.make !== undefined && { make: model.make }),
        ...(model.model !== undefined && { model: model.model }),
        ...(model.manufactureYear !== undefined && { manufactureYear: model.manufactureYear }),
        ...(model.color !== undefined && { color: model.color }),
        ...(model.seatingCapacity !== undefined && { seatingCapacity: model.seatingCapacity }),
        ...(model.vehicleTypeId !== undefined && { vehicleTypeId: model.vehicleTypeId }),
        ...(model.defaultDriverId !== undefined && { defaultDriverId: model.defaultDriverId }),
        ...(model.isActive !== undefined && { isActive: model.isActive }),
        ...(model.notes !== undefined && { notes: model.notes }),
        updatedById: actorUserId,
      },
      select: fleetCarSelect,
    });
    return toFleetCarDto(row);
  }

  /** Soft delete, so a car that has carried customers keeps its history. */
  async delete(id: number, actorUserId: string | null): Promise<FleetCarDto> {
    const row = await prisma.fleetCar.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, updatedById: actorUserId },
      select: fleetCarSelect,
    });
    return toFleetCarDto(row);
  }

  async countBookings(carId: number): Promise<number> {
    return prisma.fleetBooking.count({ where: { carId, deletedAt: null } });
  }

  /** Rentals that still hold this car from now on - what blocks deactivating it. */
  async countUpcomingBookings(carId: number): Promise<number> {
    return prisma.fleetBooking.count({
      where: { carId, deletedAt: null, status: { in: FLEET_BLOCKING_STATUSES as FleetBookingStatus[] }, slotEnd: { gte: new Date() } },
    });
  }
}

/* ------------------------------------------------------------------- drivers */

export class FleetDriverRepository implements IFleetDriverRepository {
  async findAll(filters?: FleetDriverFilterParams): Promise<ListResponseDto<FleetDriverDto>> {
    const where: Prisma.FleetDriverWhereInput = { deletedAt: null };
    if (filters?.isActive != null) where.isActive = filters.isActive;
    if (filters?.ownerId) where.ownerId = filters.ownerId;
    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search, mode: 'insensitive' } },
        { licenseNumber: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const [rows, totalRecord] = await Promise.all([
      prisma.fleetDriver.findMany({
        where,
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: fleetDriverSelect,
      }),
      prisma.fleetDriver.count({ where }),
    ]);

    return { totalRecord, data: rows.map(toFleetDriverDto) };
  }

  async findById(id: number): Promise<FleetDriverDto | null> {
    const row = await prisma.fleetDriver.findFirst({ where: { id, deletedAt: null }, select: fleetDriverSelect });
    return row ? toFleetDriverDto(row) : null;
  }

  async phoneExists(phone: string, exceptId?: number): Promise<boolean> {
    const row = await prisma.fleetDriver.findFirst({
      where: { phone, deletedAt: null, ...(exceptId ? { id: { not: exceptId } } : {}) },
      select: { id: true },
    });
    return row != null;
  }

  async licenceExists(licenseNumber: string, exceptId?: number): Promise<boolean> {
    const row = await prisma.fleetDriver.findFirst({
      where: { licenseNumber, deletedAt: null, ...(exceptId ? { id: { not: exceptId } } : {}) },
      select: { id: true },
    });
    return row != null;
  }

  async create(model: CreateFleetDriverModel, actorUserId: string | null, ownerId: string | null = null): Promise<FleetDriverDto> {
    const row = await prisma.fleetDriver.create({
      data: {
        ownerId,
        name: model.name,
        phone: model.phone,
        licenseNumber: model.licenseNumber,
        licenseExpiry: model.licenseExpiry ? new Date(model.licenseExpiry) : null,
        isActive: model.isActive ?? true,
        notes: model.notes ?? null,
        createdById: actorUserId,
      },
      select: fleetDriverSelect,
    });
    return toFleetDriverDto(row);
  }

  async update(id: number, model: UpdateFleetDriverModel, actorUserId: string | null): Promise<FleetDriverDto> {
    const row = await prisma.fleetDriver.update({
      where: { id },
      data: {
        ...(model.name !== undefined && { name: model.name }),
        ...(model.phone !== undefined && { phone: model.phone }),
        ...(model.licenseNumber !== undefined && { licenseNumber: model.licenseNumber }),
        ...(model.licenseExpiry !== undefined && { licenseExpiry: model.licenseExpiry ? new Date(model.licenseExpiry) : null }),
        ...(model.isActive !== undefined && { isActive: model.isActive }),
        ...(model.notes !== undefined && { notes: model.notes }),
        updatedById: actorUserId,
      },
      select: fleetDriverSelect,
    });
    return toFleetDriverDto(row);
  }

  async delete(id: number, actorUserId: string | null): Promise<FleetDriverDto> {
    const row = await prisma.fleetDriver.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, updatedById: actorUserId },
      select: fleetDriverSelect,
    });
    return toFleetDriverDto(row);
  }

  async countBookings(driverId: number): Promise<number> {
    return prisma.fleetBooking.count({ where: { driverId, deletedAt: null } });
  }

  async countUpcomingBookings(driverId: number): Promise<number> {
    return prisma.fleetBooking.count({
      where: { driverId, deletedAt: null, status: { in: FLEET_BLOCKING_STATUSES as FleetBookingStatus[] }, slotEnd: { gte: new Date() } },
    });
  }
}

/* ------------------------------------------------------------------ rentals */

/** What a clash test needs to know, and the rental it ran into. */
export interface FleetClash {
  id: number;
  reference: string;
  slotStart: Date;
  slotEnd: Date;
  /** Which of the two was already taken; both can be, and the car is reported first. */
  subject: 'CAR' | 'DRIVER';
}

/** Thrown inside the create transaction to undo it when the return leg is already sold. */
class ReturnLegTaken extends Error {
  constructor() {
    super('RETURN_LEG_TAKEN');
    this.name = 'ReturnLegTaken';
  }
}

/**
 * Midnight UTC of a calendar day, the form every `bookingDate` is stored in.
 *
 * Accepts the `YYYY-MM-DD` the API is given and the Date a caller may pass instead, so a
 * filter never compares a timestamp against a day key and quietly drops that whole day.
 */
const dayKey = (value: Date | string): Date =>
  typeof value === 'string' ? new Date(`${value.slice(0, 10)}T00:00:00.000Z`) : new Date(`${value.toISOString().slice(0, 10)}T00:00:00.000Z`);

export class FleetBookingRepository implements IFleetBookingRepository {
  async findAll(filters?: FleetBookingFilterParams): Promise<ListResponseDto<FleetBookingDto>> {
    const where: Prisma.FleetBookingWhereInput = { deletedAt: null };
    if (filters?.status) where.status = filters.status as FleetBookingStatus;
    if (filters?.carId != null) where.carId = filters.carId;
    if (filters?.driverId != null) where.driverId = filters.driverId;
    if (filters?.ownerId) where.car = { ownerId: filters.ownerId };
    if (filters?.bookingDate) {
      where.bookingDate = dayKey(filters.bookingDate);
    } else if (filters?.startDate || filters?.endDate) {
      // A window of days, for the register's date filter. Both ends are inclusive, which is
      // what a person picking "1 Jan to 31 Jan" means; `bookingDate` is already midnight UTC
      // of the calendar day, so comparing against another day key needs no time arithmetic.
      where.bookingDate = {
        ...(filters.startDate ? { gte: dayKey(filters.startDate) } : {}),
        ...(filters.endDate ? { lte: dayKey(filters.endDate) } : {}),
      };
    }
    if (filters?.search) {
      where.OR = [
        { reference: { contains: filters.search, mode: 'insensitive' } },
        { customerName: { contains: filters.search, mode: 'insensitive' } },
        { customerPhone: { contains: filters.search, mode: 'insensitive' } },
        { fromAddress: { contains: filters.search, mode: 'insensitive' } },
        { toAddress: { contains: filters.search, mode: 'insensitive' } },
        { car: { registrationNumber: { contains: filters.search, mode: 'insensitive' } } },
      ];
    }

    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 20;
    const showAll = filters?.showAllRecords === true;

    const [rows, totalRecord] = await Promise.all([
      prisma.fleetBooking.findMany({
        where,
        orderBy: [{ slotStart: 'desc' }, { id: 'desc' }],
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: fleetBookingSelect,
      }),
      prisma.fleetBooking.count({ where }),
    ]);

    return { totalRecord, data: rows.map(toFleetBookingDto) };
  }

  async findById(id: number): Promise<FleetBookingDto | null> {
    const row = await prisma.fleetBooking.findFirst({ where: { id, deletedAt: null }, select: fleetBookingSelect });
    return row ? toFleetBookingDto(row) : null;
  }

  async findByToken(tripToken: string): Promise<FleetBookingDto | null> {
    const row = await prisma.fleetBooking.findFirst({ where: { tripToken, deletedAt: null }, select: fleetBookingSelect });
    return row ? toFleetBookingDto(row) : null;
  }

  /** Every rental holding a car on one day, for the schedule. */
  async findForDay(day: Date, ownerId?: string): Promise<FleetBookingDto[]> {
    const rows = await prisma.fleetBooking.findMany({
      where: { deletedAt: null, bookingDate: day, status: { in: FLEET_BLOCKING_STATUSES as FleetBookingStatus[] }, ...(ownerId ? { car: { ownerId } } : {}) },
      orderBy: [{ slotStart: 'asc' }],
      select: fleetBookingSelect,
    });
    return rows.map(toFleetBookingDto);
  }

  /**
   * Whether a car or its driver is already spoken for in a window.
   *
   * Two half-open intervals overlap when `start < otherEnd AND end > otherStart`. Written
   * that way rather than with `<=` deliberately: back-to-back slots, 12:00-15:00 then
   * 15:00-16:00, touch at a point and must both be allowed. A full-day booking is stored
   * as the whole day, so it falls out of the same comparison with no special case.
   *
   * `exceptId` is for an edit: a booking never clashes with itself.
   */
  async findClash(carId: number, driverId: number, slotStart: Date, slotEnd: Date, exceptId?: number): Promise<FleetClash | null> {
    const overlapping = await prisma.fleetBooking.findMany({
      where: {
        deletedAt: null,
        status: { in: FLEET_BLOCKING_STATUSES as FleetBookingStatus[] },
        ...(exceptId ? { id: { not: exceptId } } : {}),
        OR: [{ carId }, { driverId }],
        slotStart: { lt: slotEnd },
        slotEnd: { gt: slotStart },
      },
      orderBy: { slotStart: 'asc' },
      select: { id: true, reference: true, slotStart: true, slotEnd: true, carId: true, driverId: true },
    });

    if (overlapping.length === 0) return null;

    // The car is reported first: "that car is taken" is the message the counter can act
    // on, and swapping the driver would not help.
    const byCar = overlapping.find((row) => row.carId === carId);
    const row = byCar ?? overlapping[0]!;
    return { id: row.id, reference: row.reference, slotStart: row.slotStart, slotEnd: row.slotEnd, subject: byCar ? 'CAR' : 'DRIVER' };
  }

  /**
   * Creates a rental, holding a row lock on the car and the driver across the check.
   *
   * Without the lock two staff clicking Save at the same instant both read "free" and both
   * write, and one customer turns up to a car that has gone. `SELECT ... FOR UPDATE`
   * inside the transaction makes the second one wait until the first has committed, so it
   * sees the booking that was just made. Car first, then driver, always in that order:
   * two transactions that take the same locks in the same order cannot deadlock.
   */
  async createWithLock(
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
      /**
       * The trip whose empty drive home this rental fills.
       *
       * Linked inside the same transaction as the create, so a return leg somebody else
       * sold first rolls the whole thing back rather than leaving an orphan rental on
       * the schedule that nobody meant to make.
       */
      returnForBookingId: number | null;
    },
    actorUserId: string | null
  ): Promise<{ booking: FleetBookingDto } | { clash: FleetClash } | { returnTaken: true }> {
    try {
      return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "FleetCar" WHERE id = ${data.carId} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM "FleetDriver" WHERE id = ${data.driverId} FOR UPDATE`;

      const overlapping = await tx.fleetBooking.findMany({
        where: {
          deletedAt: null,
          status: { in: FLEET_BLOCKING_STATUSES as FleetBookingStatus[] },
          OR: [{ carId: data.carId }, { driverId: data.driverId }],
          slotStart: { lt: data.slotEnd },
          slotEnd: { gt: data.slotStart },
        },
        orderBy: { slotStart: 'asc' },
        select: { id: true, reference: true, slotStart: true, slotEnd: true, carId: true, driverId: true },
      });

      if (overlapping.length > 0) {
        const byCar = overlapping.find((row) => row.carId === data.carId);
        const row = byCar ?? overlapping[0]!;
        return { clash: { id: row.id, reference: row.reference, slotStart: row.slotStart, slotEnd: row.slotEnd, subject: byCar ? 'CAR' : 'DRIVER' } };
      }

      const created = await tx.fleetBooking.create({
        data: {
          reference: data.reference,
          tripToken: data.tripToken,
          carId: data.carId,
          driverId: data.driverId,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          fromAddress: data.fromAddress,
          fromLatitude: data.fromLatitude,
          fromLongitude: data.fromLongitude,
          toAddress: data.toAddress,
          toLatitude: data.toLatitude,
          toLongitude: data.toLongitude,
          tripType: data.tripType as never,
          bookingDate: data.bookingDate,
          isFullDay: data.isFullDay,
          slotStart: data.slotStart,
          slotEnd: data.slotEnd,
          returnAt: data.returnAt,
          price: data.price,
          advanceAmount: data.advanceAmount,
          createdById: actorUserId,
        },
        select: fleetBookingSelect,
      });

      if (data.returnForBookingId != null) {
        // `returnBookingId: null` in the filter is what makes a second return leg
        // impossible: the first one to commit takes it, the second changes no rows.
        const linked = await tx.fleetBooking.updateMany({
          where: { id: data.returnForBookingId, deletedAt: null, returnBookingId: null },
          data: { returnBookingId: created.id },
        });
        if (linked.count !== 1) {
          // Rolls back the rental created a moment ago, which is the point of doing both
          // in one transaction.
          throw new ReturnLegTaken();
        }
      }

      return { booking: toFleetBookingDto(created) };
      });
    } catch (error) {
      if (error instanceof ReturnLegTaken) return { returnTaken: true };
      throw error;
    }
  }

  /**
   * Moves a rental, holding the same row locks the create path holds.
   *
   * Without this an edit is a check-then-act: two staff dragging two different bookings
   * into the same free slot both read "free" and both write. The create path has been
   * locked since it was written; this is the other half of the same guarantee.
   *
   * The car and driver being moved *to* are the rows locked, in the same order as
   * `createWithLock` - car then driver - so the two can never deadlock against each other.
   */
  async updateWithLock(
    id: number,
    target: { carId: number; driverId: number; slotStart: Date; slotEnd: Date },
    data: Prisma.FleetBookingUpdateInput
  ): Promise<{ booking: FleetBookingDto } | { clash: FleetClash }> {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "FleetCar" WHERE id = ${target.carId} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM "FleetDriver" WHERE id = ${target.driverId} FOR UPDATE`;

      const overlapping = await tx.fleetBooking.findMany({
        where: {
          deletedAt: null,
          status: { in: FLEET_BLOCKING_STATUSES as FleetBookingStatus[] },
          id: { not: id },
          OR: [{ carId: target.carId }, { driverId: target.driverId }],
          slotStart: { lt: target.slotEnd },
          slotEnd: { gt: target.slotStart },
        },
        orderBy: { slotStart: 'asc' },
        select: { id: true, reference: true, slotStart: true, slotEnd: true, carId: true, driverId: true },
      });

      if (overlapping.length > 0) {
        const byCar = overlapping.find((row) => row.carId === target.carId);
        const row = byCar ?? overlapping[0]!;
        return { clash: { id: row.id, reference: row.reference, slotStart: row.slotStart, slotEnd: row.slotEnd, subject: byCar ? 'CAR' : 'DRIVER' } };
      }

      const updated = await tx.fleetBooking.update({ where: { id }, data, select: fleetBookingSelect });
      return { booking: toFleetBookingDto(updated) };
    });
  }

  async update(id: number, data: Prisma.FleetBookingUpdateInput): Promise<FleetBookingDto> {
    const row = await prisma.fleetBooking.update({ where: { id }, data, select: fleetBookingSelect });
    return toFleetBookingDto(row);
  }

  /**
   * Moves a rental on only if it is still in the state the caller saw.
   *
   * The same conditional-update trick the marketplace uses for first-to-accept: `count` of
   * 1 means this caller made the change, 0 means somebody else got there first. Two staff
   * cancelling at once therefore cannot both "succeed".
   */
  async changeStatus(id: number, from: FleetBookingStatus[], data: Prisma.FleetBookingUpdateManyMutationInput): Promise<boolean> {
    const result = await prisma.fleetBooking.updateMany({ where: { id, deletedAt: null, status: { in: from } }, data });
    return result.count === 1;
  }

  async detachReturnLeg(returnBookingId: number): Promise<void> {
    await prisma.fleetBooking.updateMany({ where: { returnBookingId }, data: { returnBookingId: null } });
  }

  /** Cars driving home empty right now: dropped, not yet back at base. */
  async findReturningEmpty(): Promise<ReturningEmptyDto[]> {
    const rows = await prisma.fleetBooking.findMany({
      where: { deletedAt: null, returningEmptyAt: { not: null }, backAtBaseAt: null },
      orderBy: { returningEmptyAt: 'asc' },
      select: {
        id: true,
        reference: true,
        toAddress: true,
        fromAddress: true,
        droppedAt: true,
        returningEmptyAt: true,
        car: { select: { registrationNumber: true } },
        driver: { select: { id: true, name: true, phone: true } },
        returnBooking: { select: { reference: true } },
      },
    });

    return rows.map((row) => ({
      bookingId: row.id,
      reference: row.reference,
      registrationNumber: row.car.registrationNumber,
      driverId: row.driver.id,
      driverName: row.driver.name,
      driverPhone: row.driver.phone,
      emptyAt: row.toAddress,
      returningTo: row.fromAddress,
      droppedAt: row.droppedAt ?? row.returningEmptyAt!,
      returnBookingReference: row.returnBooking?.reference ?? null,
    }));
  }

  /** How many rentals already exist for a day - used to number the next reference. */
  async countForDay(day: Date): Promise<number> {
    return prisma.fleetBooking.count({ where: { bookingDate: day } });
  }

  async referenceExists(reference: string): Promise<boolean> {
    const row = await prisma.fleetBooking.findUnique({ where: { reference }, select: { id: true } });
    return row != null;
  }
}
