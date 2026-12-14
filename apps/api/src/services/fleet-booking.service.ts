import {
  FleetBookingType as PrismaFleetBookingType,
  FleetTripType as PrismaFleetTripType,
  Prisma,
} from '@prisma/client';
import {
  AdminAlertType,
  canTransitionFleetBooking,
  CreateFleetBookingDto,
  DriverTripAction,
  FLEET_BLOCKING_STATUSES,
  FLEET_BOOKING_STATUS_LABELS,
  FleetAvailabilityParams,
  FleetBookingListParams,
  FleetBookingStatus,
  FleetBookingType,
  fleetDateTimeToInstant,
  FleetReturnState,
  FleetTripType,
  getFleetAllowedDates,
  IDriverTrip,
  IFleetAvailability,
  IFleetBooking,
  PaginatedData,
  toFleetDate,
  toFleetTime,
  UpdateFleetBookingDto,
  UpdateFleetBookingStatusDto,
  UpdateFleetReturnStateDto,
} from '@taxi/shared';
import { randomBytes } from 'crypto';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { FleetBookingWithRelations } from '../database/prisma.includes';
import { AuthUser } from '../interfaces/common/auth-user.interface';
import { ITransactionManager } from '../interfaces/common/transaction-manager.interface';
import {
  FleetBookingResourceFilter,
  IAdminAlertRepository,
  IFleetBookingRepository,
  IFleetCarRepository,
  IFleetDriverRepository,
} from '../interfaces/repositories';
import { IFleetBookingService } from '../interfaces/services';
import { toDriverTripModel, toFleetBookingModel, toFleetCarModel } from '../mappers/fleet.mapper';
import { AppError } from '../utils/app-error';
import { generateBookingNumber } from '../utils/booking-number';
import { fleetScopeOf, inFleetScope } from '../utils/fleet-scope';
import { toPaginated } from '../utils/pagination';

/** What the admin asked for, before it is turned into stored instants. */
interface ScheduleInput {
  bookingDate: string;
  type: FleetBookingType;
  startTime?: string | null;
  endTime?: string | null;
  tripType: FleetTripType;
  returnTime?: string | null;
}

/** A booking's footprint on its day — enough to test two bookings for overlap. */
interface Slot {
  type: FleetBookingType;
  startAt: Date | null;
  endAt: Date | null;
}

interface ResolvedSchedule extends Slot {
  /** UTC midnight of the booking date (matches the DATE column). */
  bookingDate: Date;
  tripType: FleetTripType;
  returnAt: Date | null;
}

/** Full-day bookings take the whole day; two time slots clash when they overlap. */
const slotsClash = (a: Slot, b: Slot): boolean => {
  if (a.type === FleetBookingType.FULL_DAY || b.type === FleetBookingType.FULL_DAY) return true;
  return a.startAt! < b.endAt! && b.startAt! < a.endAt!;
};

const describeSlot = (b: FleetBookingWithRelations): string =>
  b.type === FleetBookingType.FULL_DAY || !b.startAt || !b.endAt
    ? 'full day'
    : `${toFleetTime(b.startAt)}–${toFleetTime(b.endAt)}`;

const dateOnly = (date: string): Date => new Date(`${date}T00:00:00.000Z`);
const dateString = (date: Date): string => date.toISOString().slice(0, 10);
const timeOrNull = (instant: Date | null) => (instant ? toFleetTime(instant) : null);
const newDriverToken = () => randomBytes(24).toString('base64url');

/** Trip links work until the end of the day after the booking date (fleet time zone). */
const tripLinkExpiry = (bookingDate: Date): Date => {
  const d = new Date(`${dateString(bookingDate)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 2);
  return fleetDateTimeToInstant(dateString(d), '00:00');
};

const gone = (message: string) => new AppError(410, message, 'GONE');

@injectable()
export class FleetBookingService implements IFleetBookingService {
  constructor(
    @inject(TYPES.FleetBookingRepository) private readonly bookings: IFleetBookingRepository,
    @inject(TYPES.FleetCarRepository) private readonly cars: IFleetCarRepository,
    @inject(TYPES.FleetDriverRepository) private readonly drivers: IFleetDriverRepository,
    @inject(TYPES.AdminAlertRepository) private readonly alerts: IAdminAlertRepository,
    @inject(TYPES.TransactionManager) private readonly transactions: ITransactionManager,
  ) {}

  async list(actor: AuthUser, params: FleetBookingListParams): Promise<PaginatedData<IFleetBooking>> {
    return toPaginated(
      await this.bookings.findMany(params, fleetScopeOf(actor)),
      params,
      toFleetBookingModel,
    );
  }

  async getById(actor: AuthUser, id: string): Promise<IFleetBooking> {
    return toFleetBookingModel(await this.findOrThrow(actor, id));
  }

  async create(actor: AuthUser, dto: CreateFleetBookingDto): Promise<IFleetBooking> {
    const car = await this.cars.findById(dto.carId);
    // A car outside the actor's scope is indistinguishable from a missing one.
    if (!car || !inFleetScope(actor, car.agentId)) throw AppError.notFound('Fleet car');
    if (!car.isActive) throw AppError.badRequest(`${car.plateNumber} is inactive`);

    const driverId = dto.driverId ?? car.defaultDriverId;
    if (!driverId) {
      throw AppError.badRequest('This car has no default driver — please choose a driver');
    }
    // The booking lives in the car's fleet; its driver must come from the same one.
    await this.assertDriverActive(driverId, car.agentId);

    const original = dto.returnForBookingId
      ? await this.assertCanBookReturnFor(dto.returnForBookingId, car.agentId)
      : null;

    const schedule = this.resolveSchedule({ ...dto, tripType: dto.tripType ?? FleetTripType.ONE_WAY });

    const created = await this.transactions.run(async (tx) => {
      await this.lockAndAssertFree(car.id, driverId, schedule, undefined, tx);
      const booking = await this.bookings.create(
        {
          bookingNumber: await this.newBookingNumber(tx),
          carId: car.id,
          driverId,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          fromAddress: dto.from.address,
          fromLat: dto.from.latitude ?? null,
          fromLng: dto.from.longitude ?? null,
          toAddress: dto.to.address,
          toLat: dto.to.latitude ?? null,
          toLng: dto.to.longitude ?? null,
          bookingDate: schedule.bookingDate,
          type: schedule.type as PrismaFleetBookingType,
          startAt: schedule.startAt,
          endAt: schedule.endAt,
          tripType: schedule.tripType as PrismaFleetTripType,
          returnAt: schedule.returnAt,
          driverToken: newDriverToken(),
          price: new Prisma.Decimal(dto.price),
          notes: dto.notes ?? null,
          agentId: car.agentId,
          createdById: actor.id,
        },
        tx,
      );

      if (original) {
        await this.bookings.update(
          original.id,
          {
            returnBookingId: booking.id,
            returnState: FleetReturnState.RETURN_BOOKED,
            returnStateAt: new Date(),
          },
          tx,
        );
        await this.alerts.markReadForBooking(original.id, tx);
      }
      return booking;
    });

    // Re-read so the return-leg relation is populated.
    return toFleetBookingModel((await this.bookings.findById(created.id))!);
  }

  async update(actor: AuthUser, id: string, dto: UpdateFleetBookingDto): Promise<IFleetBooking> {
    const existing = await this.findOrThrow(actor, id);
    if (existing.status !== FleetBookingStatus.CONFIRMED) {
      throw AppError.conflict(
        `Only confirmed bookings can be edited (this one is ${FLEET_BOOKING_STATUS_LABELS[existing.status].toLowerCase()})`,
      );
    }

    const carId = dto.carId ?? existing.carId;
    const driverId = dto.driverId ?? existing.driverId;
    const current: ScheduleInput = {
      bookingDate: dateString(existing.bookingDate),
      type: existing.type,
      startTime: timeOrNull(existing.startAt),
      endTime: timeOrNull(existing.endAt),
      tripType: existing.tripType,
      returnTime: timeOrNull(existing.returnAt),
    };
    const next: ScheduleInput = {
      bookingDate: dto.bookingDate ?? current.bookingDate,
      type: dto.type ?? current.type,
      startTime: dto.startTime !== undefined ? dto.startTime : current.startTime,
      endTime: dto.endTime !== undefined ? dto.endTime : current.endTime,
      tripType: dto.tripType ?? current.tripType,
      returnTime: dto.returnTime !== undefined ? dto.returnTime : current.returnTime,
    };

    const scheduleChanged =
      carId !== existing.carId ||
      driverId !== existing.driverId ||
      (Object.keys(next) as (keyof ScheduleInput)[]).some((k) => next[k] !== current[k]);

    const data: Prisma.FleetBookingUncheckedUpdateInput = {
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      ...(dto.from && {
        fromAddress: dto.from.address,
        fromLat: dto.from.latitude ?? null,
        fromLng: dto.from.longitude ?? null,
      }),
      ...(dto.to && {
        toAddress: dto.to.address,
        toLat: dto.to.latitude ?? null,
        toLng: dto.to.longitude ?? null,
      }),
      ...(dto.price !== undefined && { price: new Prisma.Decimal(dto.price) }),
      notes: dto.notes,
    };

    if (!scheduleChanged) {
      return toFleetBookingModel(await this.bookings.update(id, data));
    }

    if (carId !== existing.carId) {
      const car = await this.cars.findById(carId);
      // A booking never moves between fleets: the new car must share its owner.
      if (!car || car.agentId !== existing.agentId) throw AppError.notFound('Fleet car');
      if (!car.isActive) throw AppError.badRequest(`${car.plateNumber} is inactive`);
    }
    if (driverId !== existing.driverId) {
      await this.assertDriverActive(driverId, existing.agentId);
    }

    const schedule = this.resolveSchedule(next);

    const updated = await this.transactions.run(async (tx) => {
      await this.lockAndAssertFree(carId, driverId, schedule, id, tx);
      return this.bookings.update(
        id,
        {
          ...data,
          carId,
          driverId,
          bookingDate: schedule.bookingDate,
          type: schedule.type as PrismaFleetBookingType,
          startAt: schedule.startAt,
          endAt: schedule.endAt,
          tripType: schedule.tripType as PrismaFleetTripType,
          returnAt: schedule.returnAt,
        },
        tx,
      );
    });
    return toFleetBookingModel(updated);
  }

  async updateStatus(
    actor: AuthUser,
    id: string,
    dto: UpdateFleetBookingStatusDto,
  ): Promise<IFleetBooking> {
    const existing = await this.findOrThrow(actor, id);
    if (!canTransitionFleetBooking(existing.status, dto.status)) {
      throw AppError.conflict(
        `A ${FLEET_BOOKING_STATUS_LABELS[existing.status].toLowerCase()} booking cannot be marked ` +
          `${FLEET_BOOKING_STATUS_LABELS[dto.status].toLowerCase()}`,
      );
    }

    if (dto.status === FleetBookingStatus.ONGOING) {
      return toFleetBookingModel(await this.startTrip(existing));
    }
    if (dto.status === FleetBookingStatus.COMPLETED) {
      return toFleetBookingModel(await this.completeTrip(existing));
    }

    // Cancelled. If this was the return leg of a one-way trip, that car is empty again.
    const updated = await this.transactions.run(async (tx) => {
      const booking = await this.bookings.update(
        id,
        { status: FleetBookingStatus.CANCELLED, cancellationReason: dto.reason?.trim() || null },
        tx,
      );
      if (existing.returnFor) {
        await this.bookings.update(
          existing.returnFor.id,
          {
            returnBookingId: null,
            returnState: FleetReturnState.RETURNING_EMPTY,
            returnStateAt: new Date(),
          },
          tx,
        );
      }
      return booking;
    });
    return toFleetBookingModel(updated);
  }

  async updateReturnState(
    actor: AuthUser,
    id: string,
    dto: UpdateFleetReturnStateDto,
  ): Promise<IFleetBooking> {
    const existing = await this.findOrThrow(actor, id);
    return toFleetBookingModel(await this.markBackAtBase(existing, dto.state));
  }

  async regenerateLink(actor: AuthUser, id: string): Promise<IFleetBooking> {
    await this.findOrThrow(actor, id);
    return toFleetBookingModel(await this.bookings.update(id, { driverToken: newDriverToken() }));
  }

  async availability(
    actor: AuthUser,
    params: FleetAvailabilityParams,
  ): Promise<IFleetAvailability> {
    const scope = fleetScopeOf(actor);
    const date = params.date ?? toFleetDate(new Date());
    const dayBookings = await this.bookings.findForDate(dateOnly(date), scope);
    const cars = await this.cars.findForSchedule(
      [...new Set(dayBookings.map((b) => b.carId))],
      scope,
    );

    return {
      date,
      cars: cars.map((car) => {
        const bookings = dayBookings.filter((b) => b.carId === car.id);
        return {
          car: toFleetCarModel(car),
          bookings: bookings.map(toFleetBookingModel),
          fullyBooked: bookings.some(
            (b) =>
              b.type === FleetBookingType.FULL_DAY && FLEET_BLOCKING_STATUSES.includes(b.status),
          ),
        };
      }),
    };
  }

  // ── Driver trip link (public, token-authenticated) ───────────────────────

  async getDriverTrip(token: string): Promise<IDriverTrip> {
    const booking = await this.findByTokenOrThrow(token);
    return toDriverTripModel(booking, this.nextDriverActions(booking));
  }

  async driverAction(token: string, action: DriverTripAction): Promise<IDriverTrip> {
    const booking = await this.findByTokenOrThrow(token);
    if (!this.nextDriverActions(booking).includes(action)) {
      throw AppError.conflict('That step isn’t available right now — please refresh the page');
    }

    let updated: FleetBookingWithRelations;
    switch (action) {
      case DriverTripAction.START:
        updated = await this.startTrip(booking);
        break;
      case DriverTripAction.REACHED_DESTINATION:
        updated = await this.bookings.update(booking.id, { droppedAt: new Date() });
        break;
      case DriverTripAction.DROPPED:
      case DriverTripAction.COMPLETE:
        updated = await this.completeTrip(booking);
        break;
      case DriverTripAction.BACK_AT_BASE:
        updated = await this.markBackAtBase(booking, FleetReturnState.BACK_AT_BASE);
        break;
    }
    return toDriverTripModel(updated, this.nextDriverActions(updated));
  }

  // ── helpers ───────────────────────────────────────────────────────────────

  private nextDriverActions(b: FleetBookingWithRelations): DriverTripAction[] {
    switch (b.status) {
      case FleetBookingStatus.CONFIRMED:
        return dateString(b.bookingDate) <= toFleetDate(new Date()) ? [DriverTripAction.START] : [];
      case FleetBookingStatus.ONGOING:
        if (b.tripType === FleetTripType.ONE_WAY) return [DriverTripAction.DROPPED];
        return b.droppedAt ? [DriverTripAction.COMPLETE] : [DriverTripAction.REACHED_DESTINATION];
      case FleetBookingStatus.COMPLETED:
        return b.returnState === FleetReturnState.RETURNING_EMPTY
          ? [DriverTripAction.BACK_AT_BASE]
          : [];
      default:
        return [];
    }
  }

  private async startTrip(b: FleetBookingWithRelations): Promise<FleetBookingWithRelations> {
    if (dateString(b.bookingDate) > toFleetDate(new Date())) {
      throw AppError.badRequest('This booking is for a later date');
    }
    return this.bookings.update(b.id, { status: FleetBookingStatus.ONGOING, startedAt: new Date() });
  }

  /**
   * The only way a booking becomes COMPLETED (admin button or driver link).
   * A completed one-way trip means the car is driving back empty → alert the admin.
   */
  private async completeTrip(b: FleetBookingWithRelations): Promise<FleetBookingWithRelations> {
    const now = new Date();
    const oneWay = b.tripType === FleetTripType.ONE_WAY;

    return this.transactions.run(async (tx) => {
      const updated = await this.bookings.update(
        b.id,
        {
          status: FleetBookingStatus.COMPLETED,
          completedAt: now,
          droppedAt: b.droppedAt ?? now,
          startedAt: b.startedAt ?? now,
          ...(oneWay && { returnState: FleetReturnState.RETURNING_EMPTY, returnStateAt: now }),
        },
        tx,
      );
      if (oneWay) {
        await this.alerts.create(
          {
            type: AdminAlertType.FLEET_RETURNING_EMPTY,
            title: `Returning empty: ${b.car.plateNumber} (${b.driver.name})`,
            message:
              `${b.driver.name} dropped ${b.customerName} at ${b.toAddress} at ${toFleetTime(now)}. ` +
              `${b.car.make} ${b.car.model} is heading back empty — book a return customer?`,
            fleetBookingId: b.id,
          },
          tx,
        );
      }
      return updated;
    });
  }

  private async markBackAtBase(
    b: FleetBookingWithRelations,
    state: typeof FleetReturnState.BACK_AT_BASE,
  ): Promise<FleetBookingWithRelations> {
    if (b.returnState !== FleetReturnState.RETURNING_EMPTY) {
      throw AppError.conflict('This car is not marked as returning empty');
    }
    return this.transactions.run(async (tx) => {
      const updated = await this.bookings.update(
        b.id,
        { returnState: state, returnStateAt: new Date() },
        tx,
      );
      await this.alerts.markReadForBooking(b.id, tx);
      return updated;
    });
  }

  private async assertCanBookReturnFor(
    id: string,
    ownerAgentId: string | null,
  ): Promise<FleetBookingWithRelations> {
    const original = await this.bookings.findById(id);
    // The return leg must stay within the same fleet as the original trip.
    if (!original || original.agentId !== ownerAgentId) throw AppError.notFound('Original booking');
    if (original.returnState !== FleetReturnState.RETURNING_EMPTY) {
      throw AppError.conflict(
        `${original.bookingNumber} is not returning empty — its return leg may already be booked`,
      );
    }
    return original;
  }

  /** A booking outside the actor's scope is indistinguishable from a missing one. */
  private async findOrThrow(actor: AuthUser, id: string): Promise<FleetBookingWithRelations> {
    const booking = await this.bookings.findById(id);
    if (!booking || !inFleetScope(actor, booking.agentId)) {
      throw AppError.notFound('Fleet booking');
    }
    return booking;
  }

  private async findByTokenOrThrow(token: string): Promise<FleetBookingWithRelations> {
    const booking = await this.bookings.findByToken(token);
    if (!booking) throw AppError.notFound('Trip');
    if (booking.status === FleetBookingStatus.CANCELLED) {
      throw gone('This booking was cancelled. Please contact the office.');
    }
    if (new Date() >= tripLinkExpiry(booking.bookingDate)) {
      throw gone('This trip link has expired.');
    }
    return booking;
  }

  private async assertDriverActive(driverId: string, ownerAgentId: string | null) {
    const driver = await this.drivers.findById(driverId);
    // The driver must belong to the same fleet as the booking's car.
    if (!driver || driver.agentId !== ownerAgentId) throw AppError.notFound('Fleet driver');
    if (!driver.isActive) throw AppError.badRequest(`${driver.name} is inactive`);
  }

  /** Enforces "today or tomorrow only" and turns HH:mm times into instants. */
  private resolveSchedule(input: ScheduleInput, now = new Date()): ResolvedSchedule {
    const allowed = getFleetAllowedDates(now);
    if (!allowed.includes(input.bookingDate)) {
      throw AppError.badRequest('Bookings can only be made for today or tomorrow');
    }
    const bookingDate = dateOnly(input.bookingDate);
    const at = (time: string) => fleetDateTimeToInstant(input.bookingDate, time);

    let startAt: Date | null = null;
    let endAt: Date | null = null;
    if (input.type === FleetBookingType.TIME_SLOT) {
      if (!input.startTime || !input.endTime) {
        throw AppError.badRequest('Start and end time are required for a time-slot booking');
      }
      startAt = at(input.startTime);
      endAt = at(input.endTime);
      if (endAt <= startAt) {
        throw AppError.badRequest('End time must be after start time (on the same day)');
      }
      if (startAt <= now) throw AppError.badRequest('Start time has already passed');
    }

    let returnAt: Date | null = null;
    if (input.tripType === FleetTripType.ROUND_TRIP) {
      if (!input.returnTime) {
        throw AppError.badRequest('Return time is required for a round trip');
      }
      returnAt = at(input.returnTime);
      if (startAt && endAt && (returnAt <= startAt || returnAt >= endAt)) {
        throw AppError.badRequest(
          `Return time must be between ${input.startTime} and ${input.endTime}`,
        );
      }
      if (returnAt <= now) throw AppError.badRequest('Return time has already passed');
    }

    return { bookingDate, type: input.type, startAt, endAt, tripType: input.tripType, returnAt };
  }

  /**
   * Locks the car and driver rows, then checks neither is already held at that time.
   * Locking first means two admins booking the same car at once can't both succeed.
   */
  private async lockAndAssertFree(
    carId: string,
    driverId: string,
    schedule: ResolvedSchedule,
    excludeId: string | undefined,
    tx: DbClient,
  ) {
    await this.cars.lock(carId, tx);
    await this.drivers.lock(driverId, tx);
    await this.assertFree({ carId }, 'This car', schedule, excludeId, tx);
    await this.assertFree({ driverId }, 'This driver', schedule, excludeId, tx);
  }

  private async assertFree(
    filter: FleetBookingResourceFilter,
    label: string,
    schedule: ResolvedSchedule,
    excludeId: string | undefined,
    tx: DbClient,
  ) {
    const sameDay = await this.bookings.findBlocking(filter, schedule.bookingDate, excludeId, tx);
    const clash = sameDay.find((b) =>
      slotsClash(schedule, { type: b.type, startAt: b.startAt, endAt: b.endAt }),
    );
    if (clash) {
      throw AppError.conflict(
        `${label} is already booked (${clash.bookingNumber}, ${describeSlot(clash)}) on that day`,
      );
    }
  }

  private async newBookingNumber(tx: DbClient): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const number = `FL-${generateBookingNumber().slice(3)}`;
      if (!(await this.bookings.existsByNumber(number, tx))) return number;
    }
    throw new AppError(500, 'Could not generate a booking number, please retry');
  }
}
