import type { PaymentListParams, UpdatePaymentStatusDto } from '@taxi/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from '../query-keys';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

export function useMyPayments(params: PaymentListParams) {
  return useQuery({
    queryKey: queryKeys.payments.mine(params),
    queryFn: () => unitOfService().PaymentService.listMine(params),
    placeholderData: keepPreviousData,
  });
}

export function usePayments(params: PaymentListParams) {
  return useQuery({
    queryKey: queryKeys.payments.list(params),
    queryFn: () => unitOfService().PaymentService.listAll(params),
    placeholderData: keepPreviousData,
  });
}

export function useUpdatePaymentStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdatePaymentStatusDto }) =>
      unitOfService().PaymentService.updateStatus(id, dto),
    onSuccess: (payment) => {
      qc.invalidateQueries({ queryKey: queryKeys.payments.all });
      qc.invalidateQueries({ queryKey: queryKeys.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.drivers.stats });
      toast.success(payment.status === 'PAID' ? 'Payment marked as received' : 'Payment updated');
    },
  });
}
