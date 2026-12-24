import {
  CreateFleetBookingModel,
  CreateFleetCarModel,
  CreateFleetDriverModel,
  FleetAvailabilityDto,
  FleetBookingDto,
  FleetBookingFilterParams,
  FleetBookingStatusEnum,
  FleetCarDto,
  FleetCarFilterParams,
  FleetDriverDto,
  FleetDriverFilterParams,
  FleetScheduleRowDto,
  FleetTripActionEnum,
  FleetTripLinkDto,
  FleetTripTypeEnum,
  FLEET_BOOKING_TRANSITIONS,
  FLEET_EDITABLE_STATUSES,
  FLEET_TIME_ZONE,
  FLEET_TRIP_LINK_GRACE_DAYS,
  ListResponseDto,
  ReturningEmptyDto,
  UpdateFleetBookingModel,
  UpdateFleetCarModel,
  UpdateFleetDriverModel,
  fleetToday,
  type FleetBookingStatus,
  type FleetTripAction,
} from "@cms/types";
import { FleetBookingStatus as PrismaFleetBookingStatus } from "@prisma/client";
import crypto from "crypto";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ClientError from "../exceptions/client-error";
import ConflictError from "../exceptions/conflict-error";
import NotFoundError from "../exceptions/not-found-error";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { newTripToken } from "../repository/own-fleet.repository";
import { IOwnFleetService } from "./interfaces/Iown-fleet.service";
import { INotificationService } from "./interfaces/Inotification.service";

/** Plates are compared without separators, so MH-12 AB 1234 matches MH12AB1234. */
const normaliseRegistration = (value: string): string => value.toUpperCase().replace(/[\s-]/g, '');

/**
 * The offset between the fleet's time zone and UTC, for a given instant.
 *
 * Worked out from `Intl` rather than hard-coded as +05:30 so that a zone with daylight
 * saving would still be handled correctly if the fleet ever moved. The result is used to
 * turn "2026-12-11 09:00 in Kolkata" into the UTC instant the database stores.
 */
const zoneOffsetMinutes = (instant: Date): number => {
  const asZoned = new Date(instant.toLocaleString('en-US', { timeZone: FLEET_TIME_ZONE }));
  const asUtc = new Date(instant.toLocaleString('en-US', { timeZone: 'UTC' }));
  return Math.round((asZoned.getTime() - asUtc.getTime()) / 60_000);
};

/** A YYYY-MM-DD and HH:mm in the fleet's zone, as the UTC instant it names. */
const zonedInstant = (date: string, time: string): Date => {
  const naive = new Date(`${date}T${time}:00.000Z`);
  return new Date(naive.getTime() - zoneOffsetMinutes(naive) * 60_000);
};

/**
 * The day key a booking is filed under.
 *
 * Stored as midnight UTC of the calendar date rather than as midnight in the fleet's zone,
 * so "all bookings for the 11th" is an exact equality test that cannot be thrown off by an
 * offset change. The window the car is actually held for lives in slotStart/slotEnd.
 */
const dayKey = (date: string): Date => new Date(`${date}T00:00:00.000Z`);

@injectable()
export class OwnFleetService implements IOwnFleetService {
  constructor(
    @inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork,
    @inject(TYPES.INotificationService) private notificationService: INotificationService
  ) { }

  /* ----------------------------------------------------------------- cars */

  async getCars(filters?: FleetCarFilterParams): Promise<ListResponseDto<FleetCarDto>> {
    return this.unitOfWork.FleetCar.findAll(filters);
  }

  async getCarById(id: number, ownerId?: string): Promise<FleetCarDto> {
    const car = await this.unitOfWork.FleetCar.findById(id);
    // A fleet owner asking after someone else's car learns nothing - not even that it exists.
    if (!car || (ownerId && car.ownerId !== ownerId)) throw new NotFoundError('Fleet car not found');
    return car;
  }

  async createCar(model: CreateFleetCarModel, actorUserId: string | null, ownerId?: string): Promise<FleetCarDto> {
    const registrationNumber = normaliseRegistration(model.registrationNumber);
    if (await this.unitOfWork.FleetCar.registrationExists(registrationNumber)) {
      throw new ConflictError(`A fleet car with registration ${registrationNumber} already exists`);
    }
    // A fleet owner can only wire their car to their own driver.
    if (model.defaultDriverId != null) await this.requireDriver(model.defaultDriverId, ownerId);

    return this.unitOfWork.FleetCar.create({ ...model, registrationNumber }, actorUserId, ownerId ?? null);
  }

  async updateCar(id: number, model: UpdateFleetCarModel, actorUserId: string | null, ownerId?: string): Promise<FleetCarDto> {
    const existing = await this.getCarById(id, ownerId);

    const registrationNumber = model.registrationNumber !== undefined ? normaliseRegistration(model.registrationNumber) : undefined;
    if (registrationNumber && registrationNumber !== existing.registrationNumber) {
      if (await this.unitOfWork.FleetCar.registrationExists(registrationNumber, id)) {
        throw new ConflictError(`A fleet car with registration ${registrationNumber} already exists`);
      }
    }
    if (model.defaultDriverId != null) await this.requireDriver(model.defaultDriverId, ownerId);

    // Taking a car out of service while customers are expecting it is the one change that
    // has to be refused: the rentals have to be moved or cancelled first.
    if (model.isActive === false && existing.isActive) {
      const upcoming = await this.unitOfWork.FleetCar.countUpcomingBookings(id);
      if (upcoming > 0) {
        throw new ConflictError(`This car has ${upcoming} booking${upcoming === 1 ? '' : 's'} still to run. Move or cancel them first.`);
      }
    }

    return this.unitOfWork.FleetCar.update(id, { ...model, ...(registrationNumber !== undefined && { registrationNumber }) }, actorUserId);
  }

  async deleteCar(id: number, actorUserId: string | null, ownerId?: string): Promise<FleetCarDto> {
    await this.getCarById(id, ownerId);
    // Deleting a car that has carried customers would orphan their history, so the answer
    // is to deactivate it - and saying so is more useful than a bare refusal.
    const history = await this.unitOfWork.FleetCar.countBookings(id);
    if (history > 0) {
      throw new ConflictError('This car has booking history and cannot be deleted. Mark it inactive instead.');
    }
    return this.unitOfWork.FleetCar.delete(id, actorUserId);
  }

  /* -------------------------------------------------------------- drivers */

  async getDrivers(filters?: FleetDriverFilterParams): Promise<ListResponseDto<FleetDriverDto>> {
    return this.unitOfWork.FleetDriver.findAll(filters);
  }

  async getDriverById(id: number, ownerId?: string): Promise<FleetDriverDto> {
    return this.requireDriver(id, ownerId);
  }

  async createDriver(model: CreateFleetDriverModel, actorUserId: string | null, ownerId?: string): Promise<FleetDriverDto> {
    if (await this.unitOfWork.FleetDriver.phoneExists(model.phone)) {
      throw new ConflictError('A fleet driver with that phone number already exists');
    }
    if (await this.unitOfWork.FleetDriver.licenceExists(model.licenseNumber)) {
      throw new ConflictError('A fleet driver with that licence number already exists');
    }
    return this.unitOfWork.FleetDriver.create(model, actorUserId, ownerId ?? null);
  }

  async updateDriver(id: number, model: UpdateFleetDriverModel, actorUserId: string | null, ownerId?: string): Promise<FleetDriverDto> {
    const existing = await this.requireDriver(id, ownerId);

    if (model.phone && model.phone !== existing.phone && (await this.unitOfWork.FleetDriver.phoneExists(model.phone, id))) {
      throw new ConflictError('A fleet driver with that phone number already exists');
    }
    if (model.licenseNumber && model.licenseNumber !== existing.licenseNumber && (await this.unitOfWork.FleetDriver.licenceExists(model.licenseNumber, id))) {
      throw new ConflictError('A fleet driver with that licence number already exists');
    }

    if (model.isActive === false && existing.isActive) {
      const upcoming = await this.unitOfWork.FleetDriver.countUpcomingBookings(id);
      if (upcoming > 0) {
        throw new ConflictError(`This driver has ${upcoming} booking${upcoming === 1 ? '' : 's'} still to run. Move or cancel them first.`);
      }
    }

    return this.unitOfWork.FleetDriver.update(id, model, actorUserId);
  }

  async deleteDriver(id: number, actorUserId: string | null, ownerId?: string): Promise<FleetDriverDto> {
    await this.requireDriver(id, ownerId);
    const history = await this.unitOfWork.FleetDriver.countBookings(id);
    if (history > 0) {
      throw new ConflictError('This driver has booking history and cannot be deleted. Mark them inactive instead.');
    }
    return this.unitOfWork.FleetDriver.delete(id, actorUserId);
  }

  private async requireDriver(id: number, ownerId?: string): Promise<FleetDriverDto> {
    const driver = await this.unitOfWork.FleetDriver.findById(id);
    // Someone else's driver is as good as no driver: the refusal names no one.
    if (!driver || (ownerId && driver.ownerId !== ownerId)) throw new NotFoundError('Fleet driver not found');
    return driver;
  }

  /* ------------------------------------------------------------- rentals */

  async getBookings(filters?: FleetBookingFilterParams): Promise<ListResponseDto<FleetBookingDto>> {
    return this.unitOfWork.FleetBooking.findAll(filters);
  }

  async getBookingById(id: number, ownerId?: string): Promise<FleetBookingDto> {
    const booking = await this.unitOfWork.FleetBooking.findById(id);
    // A rental follows its car's owner; another fleet's booking is not even a name.
    if (!booking || (ownerId && booking.ownerId !== ownerId)) throw new NotFoundError('Fleet booking not found');
    return booking;
  }

  /**
   * A reference the counter can read down the phone: FL-YYMMDD-XXXXX.
   *
   * The tail is random rather than a counter, because a sequence tells anyone holding one
   * reference how many rentals the business takes - and a collision simply retries.
   */
  private async nextReference(date: string): Promise<string> {
    const ymd = date.slice(2).replace(/-/g, '');
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const tail = crypto.randomInt(0, 100000).toString().padStart(5, '0');
      const reference = `FL-${ymd}-${tail}`;
      if (!(await this.unitOfWork.FleetBooking.referenceExists(reference))) return reference;
    }
    throw new ConflictError('Could not allocate a booking reference. Please try again.');
  }

  /**
   * Turns the form's date and times into the window the car is actually held for.
   *
   * A full day is stored as the whole calendar day in the fleet's zone, so it overlaps
   * every slot that day without the clash test needing to know about full days at all.
   */
  private resolveWindow(date: string, isFullDay: boolean, startTime?: string | null, endTime?: string | null) {
    if (isFullDay) {
      const start = zonedInstant(date, '00:00');
      return { slotStart: start, slotEnd: new Date(start.getTime() + 86_400_000) };
    }
    if (!startTime || !endTime) throw new ClientError('A booking that is not for the full day needs a start and an end time');
    return { slotStart: zonedInstant(date, startTime), slotEnd: zonedInstant(date, endTime) };
  }

  /**
   * Books a fleet car at the counter.
   *
   * The date rules and the time rules are already enforced by the validator, which runs on
   * the same shared schema the form uses. What is left for the service is everything that
   * needs the database: the car and driver must exist and be in service, and the window
   * must still be free at the instant of writing - which is checked under a row lock, not
   * before it.
   */
  async createBooking(model: CreateFleetBookingModel, actorUserId: string | null, ownerId?: string): Promise<FleetBookingDto> {
    const car = await this.getCarById(model.carId, ownerId);
    if (!car.isActive) throw new ClientError('That car is out of service');

    const driverId = model.driverId ?? car.defaultDriverId;
    if (driverId == null) throw new ClientError('Choose a driver: this car has no default driver');

    const driver = await this.requireDriver(driverId, ownerId);
    if (!driver.isActive) throw new ClientError('That driver is not active');
    if (driver.isLicenceExpired) throw new ClientError(`${driver.name}'s licence has expired`);

    const isFullDay = model.isFullDay === true;
    const { slotStart, slotEnd } = this.resolveWindow(model.bookingDate, isFullDay, model.startTime, model.endTime);

    const result = await this.unitOfWork.FleetBooking.createWithLock(
      {
        reference: await this.nextReference(model.bookingDate),
        tripToken: newTripToken(),
        carId: car.id,
        driverId,
        customerName: model.customerName.trim(),
        customerPhone: model.customerPhone.trim(),
        fromAddress: model.fromAddress.trim(),
        fromLatitude: model.fromLatitude ?? null,
        fromLongitude: model.fromLongitude ?? null,
        toAddress: model.toAddress.trim(),
        toLatitude: model.toLatitude ?? null,
        toLongitude: model.toLongitude ?? null,
        tripType: model.tripType ?? FleetTripTypeEnum.OneWay,
        bookingDate: dayKey(model.bookingDate),
        isFullDay,
        slotStart,
        slotEnd,
        returnAt: model.returnTime ? zonedInstant(model.bookingDate, model.returnTime) : null,
        price: model.price,
        advanceAmount: model.advanceAmount ?? null,
        returnForBookingId: model.returnForBookingId ?? null,
      },
      actorUserId
    );

    if ('clash' in result) {
      const subject = result.clash.subject === 'CAR' ? 'That car' : 'That driver';
      throw new ConflictError(`${subject} is already booked on ${result.clash.reference} for part of that time`);
    }

    // The rental was rolled back with the link, so there is no orphan on the schedule.
    if ('returnTaken' in result) {
      throw new ConflictError('A return customer has already been booked for that trip');
    }

    return result.booking;
  }

  /**
   * Editing a confirmed rental.
   *
   * Only CONFIRMED is editable: once the car has left, the trip is a record of what
   * happened rather than a plan. Changing anything that moves the booking in time re-runs
   * the clash check; changing only the customer's name or the price does not, which is
   * why the cheap edits stay cheap.
   */
  async updateBooking(id: number, model: UpdateFleetBookingModel, actorUserId: string | null, ownerId?: string): Promise<FleetBookingDto> {
    const existing = await this.getBookingById(id, ownerId);
    if (!FLEET_EDITABLE_STATUSES.includes(existing.status)) {
      throw new ConflictError('Only a confirmed booking can be changed');
    }

    const carId = model.carId ?? existing.car.carId;
    const car = carId === existing.car.carId ? null : await this.getCarById(carId, ownerId);
    if (car && !car.isActive) throw new ClientError('That car is out of service');

    const driverId = model.driverId ?? (car ? car.defaultDriverId : existing.car.driverId);
    if (driverId == null) throw new ClientError('Choose a driver: this car has no default driver');
    if (driverId !== existing.car.driverId) {
      const driver = await this.requireDriver(driverId, ownerId);
      if (!driver.isActive) throw new ClientError('That driver is not active');
      if (driver.isLicenceExpired) throw new ClientError(`${driver.name}'s licence has expired`);
    }

    const movesInTime =
      model.bookingDate !== undefined ||
      model.isFullDay !== undefined ||
      model.startTime !== undefined ||
      model.endTime !== undefined ||
      carId !== existing.car.carId ||
      driverId !== existing.car.driverId;

    const bookingDate = model.bookingDate ?? new Date(existing.bookingDate).toISOString().slice(0, 10);
    const isFullDay = model.isFullDay ?? existing.isFullDay;

    let slotStart = new Date(existing.slotStart);
    let slotEnd = new Date(existing.slotEnd);

    if (movesInTime) {
      const startTime = model.startTime ?? (isFullDay ? null : this.timeOf(existing.slotStart));
      const endTime = model.endTime ?? (isFullDay ? null : this.timeOf(existing.slotEnd));
      ({ slotStart, slotEnd } = this.resolveWindow(bookingDate, isFullDay, startTime, endTime));
    }

    const tripType = model.tripType ?? existing.tripType;
    const returnAt =
      model.returnTime !== undefined
        ? model.returnTime
          ? zonedInstant(bookingDate, model.returnTime)
          : null
        : tripType === FleetTripTypeEnum.RoundTrip
          ? existing.returnAt
            ? new Date(existing.returnAt)
            : null
          : null;

    const changes = {
      ...(model.customerName !== undefined && { customerName: model.customerName.trim() }),
      ...(model.customerPhone !== undefined && { customerPhone: model.customerPhone.trim() }),
      ...(model.fromAddress !== undefined && { fromAddress: model.fromAddress.trim() }),
      ...(model.fromLatitude !== undefined && { fromLatitude: model.fromLatitude }),
      ...(model.fromLongitude !== undefined && { fromLongitude: model.fromLongitude }),
      ...(model.toAddress !== undefined && { toAddress: model.toAddress.trim() }),
      ...(model.toLatitude !== undefined && { toLatitude: model.toLatitude }),
      ...(model.toLongitude !== undefined && { toLongitude: model.toLongitude }),
      ...(model.price !== undefined && { price: model.price }),
      ...(model.advanceAmount !== undefined && { advanceAmount: model.advanceAmount }),
      ...(model.tripType !== undefined && { tripType: model.tripType as never }),
      returnAt,
      ...(movesInTime && {
        car: { connect: { id: carId } },
        driver: { connect: { id: driverId } },
        bookingDate: dayKey(bookingDate),
        isFullDay,
        slotStart,
        slotEnd,
      }),
      updatedById: actorUserId,
    };

    // An edit that does not move the booking cannot clash with anything, so it skips the
    // lock. One that does takes the same locks as a new booking, because an edit into a
    // free slot is the same race as a creation into one.
    if (!movesInTime) return this.unitOfWork.FleetBooking.update(id, changes);

    const result = await this.unitOfWork.FleetBooking.updateWithLock(id, { carId, driverId, slotStart, slotEnd }, changes);
    if ('clash' in result) {
      const subject = result.clash.subject === 'CAR' ? 'That car' : 'That driver';
      throw new ConflictError(`${subject} is already booked on ${result.clash.reference} for part of that time`);
    }
    return result.booking;
  }

  /** HH:mm of an instant, in the fleet's zone - the inverse of `zonedInstant`. */
  private timeOf(value: Date | string): string {
    return new Intl.DateTimeFormat('en-GB', { timeZone: FLEET_TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value));
  }

  /* ----------------------------------------------------------- lifecycle */

  /**
   * Starting, finishing or calling off a rental, from the office.
   *
   * The move is written conditionally on the status the caller saw, so two people acting
   * at once cannot both succeed - the second is told the booking has already moved
   * rather than quietly overwriting the first.
   */
  async setBookingStatus(id: number, status: FleetBookingStatus, reason: string | null, actorUserId: string | null, ownerId?: string): Promise<FleetBookingDto> {
    const existing = await this.getBookingById(id, ownerId);

    const allowed = FLEET_BOOKING_TRANSITIONS[existing.status] ?? [];
    if (!allowed.includes(status)) {
      throw new ConflictError(`A ${existing.status.toLowerCase().replace('_', ' ')} booking cannot be marked ${status.toLowerCase().replace('_', ' ')}`);
    }

    // A car cannot set off before its day. Checked against the window rather than the
    // date so an evening slot cannot be started at breakfast either.
    if (status === FleetBookingStatusEnum.OnTrip && new Date(existing.slotStart).getTime() > Date.now() + 60 * 60_000) {
      throw new ClientError('This booking cannot be started yet');
    }

    const now = new Date();
    const moved = await this.unitOfWork.FleetBooking.changeStatus(id, [existing.status as PrismaFleetBookingStatus], {
      status: status as PrismaFleetBookingStatus,
      updatedById: actorUserId,
      ...(status === FleetBookingStatusEnum.OnTrip && { startedAt: now }),
      ...(status === FleetBookingStatusEnum.Completed && { completedAt: now }),
      ...(status === FleetBookingStatusEnum.Cancelled && { cancelledAt: now, cancellationReason: reason ?? null }),
      // Completing a one-way trip from the office is the same event as the driver
      // tapping "Customer dropped": the car is now driving home empty either way.
      ...(status === FleetBookingStatusEnum.Completed &&
        existing.tripType === FleetTripTypeEnum.OneWay &&
        existing.returningEmptyAt == null && { droppedAt: now, returningEmptyAt: now }),
    });

    if (!moved) throw new ConflictError('That booking has already been updated by someone else');

    const updated = await this.getBookingById(id);

    // A cancelled return leg puts the original car back on the returning-empty board:
    // the drive home is unsold again, and the office should be able to sell it again.
    if (status === FleetBookingStatusEnum.Cancelled) {
      await this.unitOfWork.FleetBooking.detachReturnLeg(id);
    }

    if (status === FleetBookingStatusEnum.Completed && updated.returningEmptyAt != null && existing.returningEmptyAt == null) {
      this.announceReturningEmpty(updated);
    }

    return updated;
  }

  /**
   * Tells the office a car is driving home empty.
   *
   * Never awaited: a notification that fails must not fail or slow the trip step that
   * produced it, which is the same rule the marketplace follows.
   */
  private announceReturningEmpty(booking: FleetBookingDto): void {
    void this.notificationService
      .notifyFleetReturningEmpty({
        bookingId: booking.id,
        reference: booking.reference,
        registrationNumber: booking.car.registrationNumber,
        driverName: booking.car.driverName,
        customerName: booking.customerName,
        emptyAt: booking.toAddress,
        droppedAt: booking.droppedAt ? new Date(booking.droppedAt) : new Date(),
      })
      .catch(() => undefined);
  }

  /* ---------------------------------------------------------- the schedule */

  /** One row per car for a day, with its blocks - what the counter books from. */
  async getSchedule(date: string, ownerId?: string): Promise<FleetScheduleRowDto[]> {
    const [cars, bookings] = await Promise.all([
      this.unitOfWork.FleetCar.findAll({ isActive: true, showAllRecords: true, ...(ownerId ? { ownerId } : {}) }),
      this.unitOfWork.FleetBooking.findForDay(dayKey(date), ownerId),
    ]);

    return (cars.data ?? []).map((car) => {
      const own = bookings.filter((booking) => booking.car.carId === car.id);
      return { car, bookings: own, isFullyBooked: own.some((booking) => booking.isFullDay) };
    });
  }

  /** Whether each car is free for a proposed window, for the booking form. */
  async getAvailability(date: string, isFullDay: boolean, startTime?: string | null, endTime?: string | null, ownerId?: string): Promise<FleetAvailabilityDto[]> {
    const { slotStart, slotEnd } = this.resolveWindow(date, isFullDay, startTime, endTime);
    const cars = await this.unitOfWork.FleetCar.findAll({ isActive: true, showAllRecords: true, ...(ownerId ? { ownerId } : {}) });

    return Promise.all(
      (cars.data ?? []).map(async (car) => {
        // The driver is not part of this test: the form asks "is this car free", and the
        // driver can still be swapped, so -1 is passed as a driver id that matches nothing.
        // The real check at save time covers both, under a lock.
        const clash = await this.unitOfWork.FleetBooking.findClash(car.id, -1, slotStart, slotEnd);
        return {
          carId: car.id,
          registrationNumber: car.registrationNumber,
          isAvailable: clash == null,
          conflictReference: clash?.reference ?? null,
          conflictFrom: clash?.slotStart ?? null,
          conflictTo: clash?.slotEnd ?? null,
        };
      })
    );
  }

  /* ------------------------------------------------------ returning empty */

  async getReturningEmpty(): Promise<ReturningEmptyDto[]> {
    return this.unitOfWork.FleetBooking.findReturningEmpty();
  }

  /** The office marking the empty car home when the driver has not. */
  async markBackAtBase(bookingId: number, actorUserId: string | null, ownerId?: string): Promise<FleetBookingDto> {
    const booking = await this.getBookingById(bookingId, ownerId);
    if (booking.returningEmptyAt == null) throw new ClientError('That car is not returning empty');
    if (booking.backAtBaseAt != null) throw new ConflictError('That car is already back at base');

    return this.unitOfWork.FleetBooking.update(bookingId, { backAtBaseAt: new Date(), updatedById: actorUserId });
  }

  /* ------------------------------------------------------------ trip link */

  /**
   * The trip as the driver's phone sees it.
   *
   * Three different refusals, each said plainly, because the driver reading them is
   * standing in a car park: an unknown token, a cancelled booking, and a link that has
   * outlived its day. The last is what stops an old link in a chat thread being useful.
   */
  async getTripByToken(token: string): Promise<FleetTripLinkDto> {
    const booking = await this.unitOfWork.FleetBooking.findByToken(token);
    if (!booking) throw new NotFoundError('This trip link is not valid');

    if (booking.status === FleetBookingStatusEnum.Cancelled) {
      throw new ClientError('This booking was cancelled');
    }

    const expiresAfter = new Date(new Date(booking.slotEnd).getTime() + FLEET_TRIP_LINK_GRACE_DAYS * 86_400_000);
    if (Date.now() > expiresAfter.getTime()) {
      throw new ClientError('This trip link has expired');
    }

    return this.toTripLinkDto(booking);
  }

  private toTripLinkDto(booking: FleetBookingDto): FleetTripLinkDto {
    return {
      reference: booking.reference,
      status: booking.status,
      tripType: booking.tripType,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      fromAddress: booking.fromAddress,
      toAddress: booking.toAddress,
      bookingDate: booking.bookingDate,
      isFullDay: booking.isFullDay,
      slotStart: booking.slotStart,
      slotEnd: booking.slotEnd,
      returnAt: booking.returnAt,
      registrationNumber: booking.car.registrationNumber,
      carLabel: booking.car.carLabel,
      driverName: booking.car.driverName,
      nextAction: this.nextActionFor(booking),
      isReturningEmpty: booking.returningEmptyAt != null && booking.backAtBaseAt == null,
      // Deliberately absent: price, notes, customer id. Whoever holds the link holds it
      // without signing in, so it carries only what is needed to drive the trip.
    };
  }

  /**
   * The one button the driver is shown.
   *
   * A single next step rather than a menu: the driver is holding a phone at a kerb, and
   * the only question worth asking is "what have you just done?".
   */
  private nextActionFor(booking: FleetBookingDto): FleetTripAction | null {
    const oneWay = booking.tripType === FleetTripTypeEnum.OneWay;

    if (booking.status === FleetBookingStatusEnum.Confirmed) return FleetTripActionEnum.Start;

    if (booking.status === FleetBookingStatusEnum.OnTrip) {
      if (oneWay) return booking.droppedAt == null ? FleetTripActionEnum.Dropped : FleetTripActionEnum.BackAtBase;
      return booking.droppedAt == null ? FleetTripActionEnum.ReachedDestination : FleetTripActionEnum.Complete;
    }

    // A finished one-way trip still has one step left: the empty car getting home.
    if (booking.status === FleetBookingStatusEnum.Completed && oneWay && booking.returningEmptyAt != null && booking.backAtBaseAt == null) {
      return FleetTripActionEnum.BackAtBase;
    }

    return null;
  }

  /**
   * A driver reporting progress from their link.
   *
   * Every step is checked against what the trip has already done, so a double tap or a
   * step taken out of order is refused rather than silently rewriting a timestamp.
   */
  async applyTripAction(token: string, action: FleetTripAction): Promise<FleetTripLinkDto> {
    const trip = await this.getTripByToken(token);
    const booking = await this.unitOfWork.FleetBooking.findByToken(token);
    if (!booking) throw new NotFoundError('This trip link is not valid');

    if (trip.nextAction !== action) {
      throw new ConflictError('That step has already been taken, or it is not the next one');
    }

    if (action === FleetTripActionEnum.Start) {
      // Same guard as the office's: the day has to have arrived.
      if (new Date(booking.slotStart).getTime() > Date.now() + 60 * 60_000) {
        throw new ClientError('The Start button will work on the day of the trip');
      }
      const moved = await this.unitOfWork.FleetBooking.changeStatus(booking.id, [PrismaFleetBookingStatus.CONFIRMED], {
        status: PrismaFleetBookingStatus.ON_TRIP,
        startedAt: new Date(),
      });
      if (!moved) throw new ConflictError('That booking has already been updated');
    }

    if (action === FleetTripActionEnum.Dropped) {
      const now = new Date();
      await this.unitOfWork.FleetBooking.update(booking.id, { droppedAt: now, returningEmptyAt: now, status: PrismaFleetBookingStatus.COMPLETED, completedAt: now });
      this.announceReturningEmpty(await this.getBookingById(booking.id));
    }

    if (action === FleetTripActionEnum.ReachedDestination) {
      await this.unitOfWork.FleetBooking.update(booking.id, { droppedAt: new Date() });
    }

    if (action === FleetTripActionEnum.Complete) {
      const moved = await this.unitOfWork.FleetBooking.changeStatus(booking.id, [PrismaFleetBookingStatus.ON_TRIP], {
        status: PrismaFleetBookingStatus.COMPLETED,
        completedAt: new Date(),
      });
      if (!moved) throw new ConflictError('That booking has already been updated');
    }

    if (action === FleetTripActionEnum.BackAtBase) {
      await this.unitOfWork.FleetBooking.update(booking.id, { backAtBaseAt: new Date() });
    }

    return this.getTripByToken(token);
  }

  /**
   * Issues a fresh trip link, which kills the old one.
   *
   * The token is the whole credential, so "the driver forwarded the link to someone" has
   * exactly one remedy: replace it.
   */
  async rotateTripToken(bookingId: number, actorUserId: string | null, ownerId?: string): Promise<FleetBookingDto> {
    await this.getBookingById(bookingId, ownerId);
    return this.unitOfWork.FleetBooking.update(bookingId, { tripToken: newTripToken(), updatedById: actorUserId });
  }

  /**
   * The return leg, pre-filled.
   *
   * Same car and driver, the route reversed, today, starting at the next half hour - the
   * values a manager would type anyway. Nothing is saved here: it is a draft the form
   * opens with, and the booking it becomes goes through `createBooking` like any other,
   * clash check and all.
   */
  async getReturnLegDraft(bookingId: number, ownerId?: string): Promise<CreateFleetBookingModel> {
    const booking = await this.getBookingById(bookingId, ownerId);
    if (booking.returningEmptyAt == null) throw new ClientError('That car is not returning empty');
    if (booking.returnBookingId != null) throw new ConflictError('A return customer has already been booked for that trip');

    const now = new Date();
    const nextHalfHour = new Date(Math.ceil(now.getTime() / 1_800_000) * 1_800_000);
    const today = fleetToday(now);

    return {
      carId: booking.car.carId,
      driverId: booking.car.driverId,
      customerName: '',
      customerPhone: '',
      // Reversed: the car is at the drop and heading back to where it started. The fixes
      // swap with the addresses, or the draft would open with the map pointing the wrong way.
      fromAddress: booking.toAddress,
      fromLatitude: booking.toLatitude,
      fromLongitude: booking.toLongitude,
      toAddress: booking.fromAddress,
      toLatitude: booking.fromLatitude,
      toLongitude: booking.fromLongitude,
      tripType: FleetTripTypeEnum.OneWay,
      bookingDate: today,
      isFullDay: false,
      startTime: this.timeOf(nextHalfHour),
      endTime: this.timeOf(new Date(nextHalfHour.getTime() + 2 * 3_600_000)),
      price: 0,
      returnForBookingId: booking.id,
    };
  }
}
