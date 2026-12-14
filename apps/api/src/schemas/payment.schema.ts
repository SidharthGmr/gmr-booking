import {
  PaymentListParams,
  PaymentMethod,
  PaymentStatus,
  UpdatePaymentStatusDto,
} from '@taxi/shared';
import { z } from 'zod';
import { listQuerySchema, SchemaFor } from './common.schema';

export const updatePaymentStatusSchema = z.object({
  status: z.nativeEnum(PaymentStatus),
  transactionRef: z.string().trim().max(100).optional(),
}) satisfies SchemaFor<UpdatePaymentStatusDto>;

export const paymentListQuerySchema = listQuerySchema.extend({
  status: z.nativeEnum(PaymentStatus).optional(),
  method: z.nativeEnum(PaymentMethod).optional(),
}) satisfies SchemaFor<PaymentListParams>;
