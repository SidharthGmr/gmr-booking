import { BookingStatus } from '../enums';
import { ICoordinates } from '../models/location.model';

export interface LocationInputDto extends ICoordinates {
  address: string;
}

export interface CreateBookingDto {
  pickup: LocationInputDto;
  dropoff: LocationInputDto;
}

/** Status changes a driver can push once a ride is assigned to them. */
export type DriverRideStatus =
  | typeof BookingStatus.ARRIVED
  | typeof BookingStatus.STARTED
  | typeof BookingStatus.COMPLETED;

export interface UpdateBookingStatusDto {
  status: DriverRideStatus;
  /**
   * Required to move an ARRIVED ride to STARTED: the 4-digit start code the
   * rider's app shows once the driver arrives. The rider shares it in person,
   * which proves the driver actually picked them up.
   */
  otp?: string;
}

export interface CancelBookingDto {
  reason?: string;
}
