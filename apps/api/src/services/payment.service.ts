import {
  IPayment,
  PaginatedData,
  PaymentListParams,
  PaymentMethod,
  PaymentStatus,
  UpdatePaymentStatusDto,
  UserRole,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { AuthUser } from '../interfaces/common/auth-user.interface';
import { IPaymentRepository } from '../interfaces/repositories';
import { IDriverService, IPaymentService } from '../interfaces/services';
import { toPaymentWithBookingModel } from '../mappers/payment.mapper';
import { AppError } from '../utils/app-error';
import { toPaginated } from '../utils/pagination';

@injectable()
export class PaymentService implements IPaymentService {
  constructor(
    @inject(TYPES.PaymentRepository) private readonly paymentRepository: IPaymentRepository,
    @inject(TYPES.DriverService) private readonly driverService: IDriverService,
  ) {}

  async listMine(actor: AuthUser, params: PaymentListParams): Promise<PaginatedData<IPayment>> {
    const scope =
      actor.role === UserRole.DRIVER
        ? { driverId: (await this.driverService.getEntityByUserId(actor.id)).id }
        : { customerId: actor.id };
    const result = await this.paymentRepository.findMany(params, scope);
    return toPaginated(result, params, toPaymentWithBookingModel);
  }

  async listAll(params: PaymentListParams): Promise<PaginatedData<IPayment>> {
    const result = await this.paymentRepository.findMany(params);
    return toPaginated(result, params, toPaymentWithBookingModel);
  }

  async updateStatus(
    actor: AuthUser,
    id: string,
    dto: UpdatePaymentStatusDto,
  ): Promise<IPayment> {
    const payment = await this.paymentRepository.findById(id);
    if (!payment) throw AppError.notFound('Payment');

    if (actor.role === UserRole.DRIVER) {
      // Drivers can only confirm they collected cash for their own ride.
      const driver = await this.driverService.getEntityByUserId(actor.id);
      if (payment.booking.driverId !== driver.id) throw AppError.notFound('Payment');
      if (payment.method !== PaymentMethod.CASH || dto.status !== PaymentStatus.PAID) {
        throw AppError.forbidden('Drivers can only mark cash payments as collected');
      }
      if (payment.status !== PaymentStatus.PENDING) {
        throw AppError.conflict('This payment has already been settled');
      }
    }

    const updated = await this.paymentRepository.update(id, {
      status: dto.status,
      transactionRef: dto.transactionRef ?? payment.transactionRef,
      paidAt: dto.status === PaymentStatus.PAID ? (payment.paidAt ?? new Date()) : null,
    });
    return toPaymentWithBookingModel(updated);
  }
}
