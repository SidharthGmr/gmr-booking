import {
  AuthResponseDto,
  AvailabilityStatus,
  ChangePasswordDto,
  CurrentUserDto,
  LoginDto,
  RegisterDto,
  UserRole,
  UserStatus,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { SafeUser } from '../database/prisma.includes';
import { ITransactionManager } from '../interfaces/common/transaction-manager.interface';
import {
  IDriverAvailabilityRepository,
  IDriverRepository,
  IUserRepository,
} from '../interfaces/repositories';
import { IAuthService, IPasswordService, ITokenService } from '../interfaces/services';
import { toDriverModel } from '../mappers/driver.mapper';
import { toUserModel } from '../mappers/user.mapper';
import { AppError } from '../utils/app-error';

@injectable()
export class AuthService implements IAuthService {
  constructor(
    @inject(TYPES.UserRepository) private readonly userRepository: IUserRepository,
    @inject(TYPES.DriverRepository) private readonly driverRepository: IDriverRepository,
    @inject(TYPES.DriverAvailabilityRepository)
    private readonly availabilityRepository: IDriverAvailabilityRepository,
    @inject(TYPES.PasswordService) private readonly passwordService: IPasswordService,
    @inject(TYPES.TokenService) private readonly tokenService: ITokenService,
    @inject(TYPES.TransactionManager) private readonly transactions: ITransactionManager,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const email = dto.email.toLowerCase();
    const existing = await this.userRepository.findByEmailOrPhone(email, dto.phone);
    if (existing) {
      throw AppError.conflict(
        existing.email === email
          ? 'An account with this email already exists'
          : 'An account with this phone number already exists',
      );
    }

    const isDriver = dto.role === UserRole.DRIVER;
    const licenseNumber = dto.licenseNumber?.toUpperCase();
    if (isDriver) {
      if (!licenseNumber) throw AppError.badRequest('Driving licence number is required for drivers');
      if (await this.driverRepository.findByLicenseNumber(licenseNumber)) {
        throw AppError.conflict('This driving licence number is already registered');
      }
    }

    const passwordHash = await this.passwordService.hash(dto.password);

    const user = await this.transactions.run(async (tx) => {
      const created = await this.userRepository.create(
        { name: dto.name, email, phone: dto.phone, passwordHash, role: dto.role },
        tx,
      );
      if (isDriver && licenseNumber) {
        const driver = await this.driverRepository.create(
          {
            userId: created.id,
            licenseNumber,
            licenseExpiry: dto.licenseExpiry ? new Date(dto.licenseExpiry) : null,
          },
          tx,
        );
        await this.availabilityRepository.setStatus(driver.id, AvailabilityStatus.OFFLINE, tx);
      }
      return created;
    });

    return this.issueToken(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.userRepository.findByEmailWithSecret(dto.email);
    // Same message for unknown email and bad password — don't reveal which accounts exist.
    const valid = user && (await this.passwordService.compare(dto.password, user.passwordHash));
    if (!user || !valid) throw AppError.unauthorized('Incorrect email or password');
    if (user.status === UserStatus.BLOCKED) {
      throw AppError.forbidden('Your account has been suspended. Please contact support.');
    }
    return this.issueToken(user);
  }

  async me(userId: string): Promise<CurrentUserDto> {
    const user = await this.userRepository.findById(userId);
    if (!user) throw AppError.notFound('User');
    const driver =
      user.role === UserRole.DRIVER ? await this.driverRepository.findByUserId(user.id) : null;
    return { user: toUserModel(user), driver: driver ? toDriverModel(driver) : null };
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.userRepository.findByIdWithSecret(userId);
    if (!user) throw AppError.notFound('User');
    const valid = await this.passwordService.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw AppError.badRequest('Current password is incorrect');
    if (dto.currentPassword === dto.newPassword) {
      throw AppError.badRequest('New password must be different from the current password');
    }
    const passwordHash = await this.passwordService.hash(dto.newPassword);
    await this.userRepository.update(userId, { passwordHash });
  }

  private issueToken(user: SafeUser): AuthResponseDto {
    const accessToken = this.tokenService.sign({ sub: user.id, role: user.role, email: user.email });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.tokenService.expiresIn,
      user: toUserModel(user),
    };
  }
}
