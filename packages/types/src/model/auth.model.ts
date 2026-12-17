export interface LoginModel {
  email: string;
  password: string;
}

export interface ForgotPasswordModel {
  email: string;
}

/** Reset with the OTP the user received by email. */
export interface ResetPasswordModel {
  otp: string;
  password: string;
  confirmPassword: string;
}

/** Reset with the single-use token from the reset link. */
export interface ResetPasswordTokenModel {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordModel {
  OldPassword: string;
  NewPassword: string;
  ConfirmPassword: string;
}

export interface VerifyTokenModel {
  token: string;
}

