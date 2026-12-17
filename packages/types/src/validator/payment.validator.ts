import { z } from "zod";
import { PaymentModeEnum } from "../enum/booking.enum";

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

const confirmCashShape = z.object({
  amount: z.preprocess(emptyToNull, z.coerce.number().min(0, "Amount cannot be negative").max(99999999, "Amount is too large").nullable()).optional(),
  paymentMethod: z.nativeEnum(PaymentModeEnum).optional(),
  notes: z.preprocess(emptyToNull, z.string().trim().max(1000, "Notes must be 1000 characters or fewer").nullable()).optional(),
});

export const ConfirmCashPaymentValidator = z.object({ body: confirmCashShape });
