







import {
  RegisterCustomerModel,
  RegisterDriverModel,
  UpdatePasswordModel, CustomResponse as Response, UpdateProfileModel, LoginDto, refreshTokenResponseDto, PlainDto, UserDto, LoginModel, VerifyTokenModel, ForgotPasswordModel, ResetPasswordTokenModel, CreateUserModel } from '@cms/types';
import { AxiosResponse } from 'axios';

export default interface IAccountService {
  login_response_way(model: LoginModel): Promise<AxiosResponse<Response<LoginDto>>>;
  login(model: LoginModel): Promise<AxiosResponse<LoginDto>>;
  logout(token: string): Promise<AxiosResponse<Response<PlainDto>>>
  logoutAllSession(): Promise<AxiosResponse<Response<PlainDto>>>;
  getRefreshToken(token: string): Promise<AxiosResponse<Response<refreshTokenResponseDto>>>;
  createUser(model: CreateUserModel): Promise<AxiosResponse<Response<LoginDto>>>;
  updateProfile(model: UpdateProfileModel): Promise<AxiosResponse<Response<UserDto>>>;
  verifyToken(model: VerifyTokenModel): Promise<AxiosResponse<Response<UserDto>>>;
  forgotPassword(model: ForgotPasswordModel): Promise<AxiosResponse<Response<PlainDto>>>;
  resetPassword(model: ResetPasswordTokenModel): Promise<AxiosResponse<Response<UserDto>>>;
  /** Public rider sign-up. The role is the endpoint's, never the form's. */
  registerCustomer(model: RegisterCustomerModel): Promise<AxiosResponse<Response<UserDto>>>;
  /** Public driver sign-up: the account is created, the right to take rides waits on an admin. */
  registerDriver(model: RegisterDriverModel): Promise<AxiosResponse<Response<UserDto>>>;

  registerFleetOwner(model: RegisterCustomerModel): Promise<AxiosResponse<Response<UserDto>>>;
  /** A signed-in user changing their own password; the current one is required. */
  changePassword(model: UpdatePasswordModel): Promise<AxiosResponse<Response<PlainDto>>>;
}
