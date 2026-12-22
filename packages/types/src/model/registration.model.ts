/**
 * Self-registration.
 *
 * `role` is absent by design: the endpoint decides it. A body that could name its own role
 * is how a public sign-up form becomes an admin account factory.
 */
export interface RegisterCustomerModel {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword?: string;
}

/**
 * A driver signs up with the same details as a customer; the licence details the back
 * office needs are added afterwards from the driver portal (they are optional here so a
 * Google sign-up, which has none of them, can still create the account). The right to
 * take bookings waits on an admin either way.
 */
export interface RegisterDriverModel extends RegisterCustomerModel {
  licenseNumber?: string | null;
  licenseExpiry?: Date | string | null;
  city?: string | null;
  address?: string | null;
}

/** A signed-in user changing their own password. (ChangePasswordModel is a legacy web-form shape.) */
export interface UpdatePasswordModel {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
