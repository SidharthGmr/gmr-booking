import { DriverAvailability } from '@prisma/client';
import { IDriver, IDriverAvailability } from '@taxi/shared';
import { DriverWithRelations } from '../database/prisma.includes';
import { toDateOnlyOrNull, toIso, toIsoOrNull, toNumber } from '../utils/serialize';
import { toUserModel } from './user.mapper';
import { toVehicleModel } from './vehicle.mapper';

export const toAvailabilityModel = (a: DriverAvailability | null): IDriverAvailability | null =>
  a
    ? { status: a.status, lastOnlineAt: toIsoOrNull(a.lastOnlineAt), updatedAt: toIso(a.updatedAt) }
    : null;

export const toDriverModel = (driver: DriverWithRelations): IDriver => {
  const vehicles = driver.vehicles.map(toVehicleModel);
  return {
    id: driver.id,
    userId: driver.userId,
    licenseNumber: driver.licenseNumber,
    licenseExpiry: toDateOnlyOrNull(driver.licenseExpiry),
    verificationStatus: driver.verificationStatus,
    verificationNote: driver.verificationNote,
    verifiedAt: toIsoOrNull(driver.verifiedAt),
    averageRating: toNumber(driver.averageRating),
    totalRatings: driver.totalRatings,
    totalRides: driver.totalRides,
    createdAt: toIso(driver.createdAt),
    updatedAt: toIso(driver.updatedAt),
    user: toUserModel(driver.user),
    availability: toAvailabilityModel(driver.availability),
    vehicles,
    activeVehicle: vehicles.find((v) => v.isActive) ?? null,
  };
};
