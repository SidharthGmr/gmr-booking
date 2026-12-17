import {
  CreateDriverModel,
  DriverAvailabilityDto,
  DriverDto,
  DriverFilterParams,
  DriverListItemDto,
  DriverOptionDto,
  DriverProfileDto,
  DriverStatusEnum,
  DriverVerificationModel,
  ListResponseDto,
  UpdateDriverModel,
  UpdateDriverProfileModel,
  VerificationStatusEnum,
} from "@cms/types";
import { BookingStatus, DriverStatus, VerificationStatus } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ConflictError from "../exceptions/conflict-error";
import ForbiddenError from "../exceptions/forbidden-error";
import NotFoundError from "../exceptions/not-found-error";
import { driverSelect, toDriverDto } from "../repository/driver.repository";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { IDriverService } from "./interfaces/Idriver.service";
import { INotificationService } from "./interfaces/Inotification.service";

/** Normalised once here so "+91 98765 43210" and "9876543210" are the same driver. */
const normalisePhone = (phone: string): string => phone.replace(/[\s-]/g, '').replace(/^\+?91/, '');

const toDate = (value: Date | string | null | undefined): Date | null => {
  if (value == null) return null;
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

@injectable()
export class DriverService implements IDriverService {
  constructor(
    @inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork,
    @inject(TYPES.INotificationService) private notificationService: INotificationService,
  ) { }

  async create(model: CreateDriverModel, actorUserId: string): Promise<DriverDto> {
    const phone = normalisePhone(model.phone);
    const licenseNumber = model.licenseNumber.trim().toUpperCase();

    await this.assertUnique(phone, licenseNumber);

    const row = await this.unitOfWork.transaction((transactionClient) =>
      transactionClient.driver.create({
        data: {
          name: model.name,
          phone,
          email: model.email ?? null,
          licenseNumber,
          licenseExpiry: toDate(model.licenseExpiry),
          photoUrl: model.photoUrl ?? null,
          dateOfBirth: toDate(model.dateOfBirth),
          address: model.address ?? null,
          city: model.city ?? null,
          state: model.state ?? null,
          pincode: model.pincode ?? null,
          joinedAt: toDate(model.joinedAt) ?? new Date(),
          status: (model.status ?? DriverStatusEnum.Available) as DriverStatus,
          notes: model.notes ?? null,
          createdById: actorUserId,
        },
        select: driverSelect,
      })
    );

    return toDriverDto(row);
  }

  async getAll(filters?: DriverFilterParams): Promise<ListResponseDto<DriverListItemDto>> {
    return this.unitOfWork.Driver.findAll(filters);
  }

  async getById(id: number): Promise<DriverDto> {
    const driver = await this.unitOfWork.Driver.findById(id);
    if (!driver) throw new NotFoundError('Driver not found');
    return driver;
  }

  async getOptions(): Promise<DriverOptionDto[]> {
    return this.unitOfWork.Driver.findOptions();
  }

  async update(id: number, model: UpdateDriverModel, actorUserId: string): Promise<DriverDto> {
    const existing = await this.unitOfWork.Driver.findById(id);
    if (!existing) throw new NotFoundError('Driver not found');

    const phone = model.phone !== undefined ? normalisePhone(model.phone) : undefined;
    const licenseNumber = model.licenseNumber !== undefined ? model.licenseNumber.trim().toUpperCase() : undefined;

    await this.assertUnique(phone, licenseNumber, id);

    const row = await this.unitOfWork.transaction((transactionClient) =>
      transactionClient.driver.update({
        where: { id },
        data: {
          ...(model.name !== undefined && { name: model.name }),
          ...(phone !== undefined && { phone }),
          ...(model.email !== undefined && { email: model.email }),
          ...(licenseNumber !== undefined && { licenseNumber }),
          ...(model.licenseExpiry !== undefined && { licenseExpiry: toDate(model.licenseExpiry) }),
          ...(model.photoUrl !== undefined && { photoUrl: model.photoUrl }),
          ...(model.dateOfBirth !== undefined && { dateOfBirth: toDate(model.dateOfBirth) }),
          ...(model.address !== undefined && { address: model.address }),
          ...(model.city !== undefined && { city: model.city }),
          ...(model.state !== undefined && { state: model.state }),
          ...(model.pincode !== undefined && { pincode: model.pincode }),
          ...(model.joinedAt !== undefined && { joinedAt: toDate(model.joinedAt) }),
          ...(model.status !== undefined && { status: model.status as DriverStatus }),
          ...(model.notes !== undefined && { notes: model.notes }),
          updatedById: actorUserId,
        },
        select: driverSelect,
      })
    );

    return toDriverDto(row);
  }

  async delete(id: number, actorUserId: string): Promise<DriverDto> {
    const existing = await this.unitOfWork.Driver.findById(id);
    if (!existing) throw new NotFoundError('Driver not found');

    // The soft delete is an UPDATE, so the FK never stops this; a driver removed mid-trip
    // would leave the booking pointing at nobody the dispatcher can call.
    const open = await this.unitOfWork.Driver.countActiveBookings(id);
    if (open > 0) {
      throw new ConflictError(`${existing.name} still has ${open} open booking${open === 1 ? '' : 's'}. Reassign or close them first, or set the driver to Suspended.`);
    }

    return this.unitOfWork.Driver.delete(id, actorUserId);
  }

  /* ------------------------------------------------------------------ driver self-service */

  /**
   * The driver record behind a signed-in account.
   *
   * A `DRIVER` account always has one - registration creates both together - so its absence
   * means the record was removed out from under the account, which is a 404 rather than a
   * state the driver screens should try to render.
   */
  async getByUserId(userId: string): Promise<DriverDto> {
    const driver = await this.unitOfWork.Driver.findByUserId(userId);
    if (!driver) throw new NotFoundError('No driver record is linked to this account');
    return driver;
  }

  /**
   * Everything the driver dashboard leads with, in one call: the record, the switch, the
   * standing, the earnings and whatever ride is under way.
   */
  async getProfile(userId: string): Promise<DriverProfileDto> {
    const driver = await this.getByUserId(userId);

    const [availability, vehicles, completedTrips, ratingSummary, collectedEarnings, active] = await Promise.all([
      this.unitOfWork.Driver.getAvailability(driver.id),
      this.unitOfWork.Vehicle.findByDriver(driver.id),
      this.unitOfWork.Booking.findAll({ driverId: driver.id, status: 'COMPLETED', showAllRecords: true }),
      this.unitOfWork.Review.getDriverRatingSummary(driver.id),
      this.unitOfWork.Payment.collectedForDriver(driver.id),
      this.unitOfWork.Booking.findActiveForDriver(driver.id),
    ]);

    return {
      driver,
      availability,
      vehicleCount: vehicles.length,
      completedTrips: completedTrips.totalRecord,
      averageRating: ratingSummary.averageRating,
      reviewCount: ratingSummary.reviewCount,
      collectedEarnings,
      activeBookingId: active?.id ?? null,
    };
  }

  /**
   * What a driver may change about themselves.
   *
   * Narrower than `update` on purpose: status, verification and the counters are the
   * business's, not the driver's. Changing the licence number sends the record back for
   * review - a verified driver must not be able to swap in a licence nobody checked.
   */
  async updateOwnProfile(userId: string, model: UpdateDriverProfileModel): Promise<DriverDto> {
    const driver = await this.getByUserId(userId);

    const phone = model.phone !== undefined ? normalisePhone(model.phone) : undefined;
    const licenseNumber = model.licenseNumber !== undefined ? model.licenseNumber.trim().toUpperCase() : undefined;

    await this.assertUnique(phone, licenseNumber, driver.id);

    const licenceChanged = licenseNumber !== undefined && licenseNumber !== driver.licenseNumber;

    const row = await this.unitOfWork.transaction((transactionClient) =>
      transactionClient.driver.update({
        where: { id: driver.id },
        data: {
          ...(model.name !== undefined && { name: model.name }),
          ...(phone !== undefined && { phone }),
          ...(model.email !== undefined && { email: model.email }),
          ...(licenseNumber !== undefined && { licenseNumber }),
          ...(model.licenseExpiry !== undefined && { licenseExpiry: toDate(model.licenseExpiry) }),
          ...(model.photoUrl !== undefined && { photoUrl: model.photoUrl }),
          ...(model.dateOfBirth !== undefined && { dateOfBirth: toDate(model.dateOfBirth) }),
          ...(model.address !== undefined && { address: model.address }),
          ...(model.city !== undefined && { city: model.city }),
          ...(model.state !== undefined && { state: model.state }),
          ...(model.pincode !== undefined && { pincode: model.pincode }),
          ...(licenceChanged && {
            verificationStatus: VerificationStatus.PENDING,
            verifiedAt: null,
            verificationNotes: 'Licence number changed - re-verification required',
          }),
          updatedById: userId,
        },
        select: driverSelect,
      })
    );

    return toDriverDto(row);
  }

  /**
   * The driver's own online switch.
   *
   * `isAvailable` is not theirs to set - it belongs to whether a ride is in progress - so
   * only `isOnline` moves here. `Driver.status` is updated in the same breath, which is
   * what keeps the back office's view and the driver's view from drifting apart: this
   * method is the only writer of both.
   */
  async setOwnAvailability(userId: string, isOnline: boolean): Promise<DriverAvailabilityDto> {
    const driver = await this.getByUserId(userId);

    if (isOnline && driver.verificationStatus !== VerificationStatusEnum.Approved) {
      throw new ForbiddenError('Your licence is still being verified. You can go online once an administrator approves it.');
    }
    if (isOnline && driver.status === DriverStatusEnum.Suspended) {
      throw new ForbiddenError('This account is suspended and cannot go online.');
    }

    const engaged = await this.unitOfWork.Booking.countEngagedForDriver(driver.id);

    return this.unitOfWork.transaction(async (transactionClient) => {
      await transactionClient.driver.update({
        where: { id: driver.id },
        // A driver mid-trip stays ON_TRIP whatever the switch says: going offline means
        // "no more rides after this one", not "abandon the passenger".
        data: { status: engaged > 0 ? DriverStatus.ON_TRIP : isOnline ? DriverStatus.AVAILABLE : DriverStatus.OFF_DUTY },
      });

      const row = await transactionClient.driverAvailability.upsert({
        where: { driverId: driver.id },
        create: { driverId: driver.id, isOnline, isAvailable: engaged === 0 },
        update: { isOnline, isAvailable: engaged === 0 },
        select: { driverId: true, isOnline: true, isAvailable: true, lastUpdatedAt: true },
      });

      return row;
    });
  }

  async getOwnAvailability(userId: string): Promise<DriverAvailabilityDto> {
    const driver = await this.getByUserId(userId);
    return this.unitOfWork.Driver.getAvailability(driver.id);
  }

  /* ------------------------------------------------------------------------ verification */

  /**
   * An admin's verdict on a driver.
   *
   * Rejecting or un-approving also takes the driver off the road: leaving someone online
   * whose licence has just been rejected would keep offering them rides.
   */
  async setVerification(id: number, model: DriverVerificationModel, actorUserId: string): Promise<DriverDto> {
    const existing = await this.unitOfWork.Driver.findById(id);
    if (!existing) throw new NotFoundError('Driver not found');

    const approved = model.verificationStatus === VerificationStatusEnum.Approved;

    if (!approved) {
      const engaged = await this.unitOfWork.Booking.countEngagedForDriver(id);
      if (engaged > 0) {
        throw new ConflictError(`${existing.name} is on a ride right now. Wait for it to finish before changing their verification.`);
      }
    }

    const row = await this.unitOfWork.transaction(async (transactionClient) => {
      const updated = await transactionClient.driver.update({
        where: { id },
        data: {
          verificationStatus: model.verificationStatus as VerificationStatus,
          verificationNotes: model.verificationNotes ?? null,
          verifiedAt: approved ? new Date() : null,
          verifiedById: actorUserId,
          ...(approved
            ? { status: existing.status === DriverStatusEnum.Suspended ? DriverStatus.OFF_DUTY : existing.status as DriverStatus }
            : { status: DriverStatus.OFF_DUTY }),
          updatedById: actorUserId,
        },
        select: driverSelect,
      });

      if (!approved) {
        await transactionClient.driverAvailability.upsert({
          where: { driverId: id },
          create: { driverId: id, isOnline: false, isAvailable: true },
          update: { isOnline: false },
        });
      }

      return updated;
    });

    const driver = toDriverDto(row);

    void this.notificationService.notifyDriverVerified({
      driverId: driver.id,
      driverName: driver.name,
      approved,
      notes: driver.verificationNotes,
      recipientUserId: driver.userId,
      actorUserId,
    });

    return driver;
  }

  /**
   * Frees a driver after a ride ends, or holds them while one runs.
   *
   * Called from the booking lifecycle rather than by the driver, and inside the caller's
   * transaction, so availability can never be left disagreeing with the ride that changed
   * it. A driver who went offline mid-trip stays offline; finishing a ride does not put
   * them back on the road against their wishes.
   */
  async syncEngagement(driverId: number, engaged: boolean, client: Parameters<Parameters<IUnitOfWork['transaction']>[0]>[0]): Promise<void> {
    const availability = await client.driverAvailability.upsert({
      where: { driverId },
      create: { driverId, isOnline: false, isAvailable: !engaged },
      update: { isAvailable: !engaged },
      select: { isOnline: true },
    });

    await client.driver.update({
      where: { id: driverId },
      data: { status: engaged ? DriverStatus.ON_TRIP : availability.isOnline ? DriverStatus.AVAILABLE : DriverStatus.OFF_DUTY },
    });
  }

  /**
   * Whether this driver may be handed the next ride.
   *
   * One predicate, used by the driver's own accept and by the eligibility message the
   * dashboard shows, so the button and the server can never disagree about why.
   */
  async assertCanAcceptRides(driver: DriverDto): Promise<void> {
    if (driver.verificationStatus !== VerificationStatusEnum.Approved) {
      throw new ForbiddenError('Your licence has not been verified yet, so you cannot accept rides.');
    }
    if (driver.status === DriverStatusEnum.Suspended) {
      throw new ForbiddenError('This account is suspended and cannot accept rides.');
    }

    const availability = await this.unitOfWork.Driver.getAvailability(driver.id);
    if (!availability.isOnline) {
      throw new ConflictError('Go online before accepting a ride.');
    }

    const engaged = await this.unitOfWork.Booking.countEngagedForDriver(driver.id);
    if (engaged > 0) {
      throw new ConflictError('Finish your current ride before accepting another.');
    }

    const vehicle = await this.unitOfWork.Vehicle.findPrimaryForDriver(driver.id);
    if (!vehicle) {
      throw new ConflictError('Register an active vehicle before accepting rides.');
    }
  }

  /**
   * `phone` and `licenseNumber` are unique columns, so a duplicate would surface as an
   * opaque P2002. Checking up front lets the message name the field that actually clashed.
   */
  private async assertUnique(phone?: string, licenseNumber?: string, exceptId?: number): Promise<void> {
    const [phoneTaken, licenceTaken] = await Promise.all([
      phone !== undefined ? this.unitOfWork.Driver.phoneExists(phone, exceptId) : Promise.resolve(false),
      licenseNumber !== undefined ? this.unitOfWork.Driver.licenseExists(licenseNumber, exceptId) : Promise.resolve(false),
    ]);

    if (phoneTaken) throw new ConflictError('Another driver is already registered with this phone number');
    if (licenceTaken) throw new ConflictError('Another driver is already registered with this licence number');
  }
}
