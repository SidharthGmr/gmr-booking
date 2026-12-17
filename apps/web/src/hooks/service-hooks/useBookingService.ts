import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { AssignBookingModel, BookingFilterParams, CreateBookingModel, FareQuoteModel, UpdateBookingModel, UpdateBookingStatusModel } from '@cms/types';

import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/** Every write touches the list, the summary strip and the booking itself. */
const invalidateBooking = (queryClient: ReturnType<typeof useQueryClient>, id?: number | string) => {
  queryClient.invalidateQueries({ queryKey: ['BookingService.getAll'] });
  queryClient.invalidateQueries({ queryKey: ['BookingService.getSummary'] });
  if (id !== undefined) queryClient.invalidateQueries({ queryKey: ['BookingService.getById', id] });
};

const useCreateBooking = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (model: CreateBookingModel) => unitOfService.BookingService.create(model),
    onSettled: (response) => {
      if (response && response.status === 201) invalidateBooking(queryClient);
    },
    onError: (error) => error,
  });
};

const useGetAllBookings = (params?: BookingFilterParams, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['BookingService.getAll', params],
    queryFn: () => unitOfService.BookingService.getAll(params),
    enabled,
  });
};

const useGetBookingById = (id: number | string, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['BookingService.getById', id],
    queryFn: () => unitOfService.BookingService.getById(id),
    enabled: enabled && !!id,
  });
};

const useGetBookingSummary = (enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['BookingService.getSummary'],
    queryFn: () => unitOfService.BookingService.getSummary(),
    enabled,
  });
};

type UpdateBookingArgs = { id: number | string; model: UpdateBookingModel };

const useUpdateBooking = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, model }: UpdateBookingArgs) => unitOfService.BookingService.update(id, model),
    onSettled: (response, _error, variables) => {
      if (response && response.status === 200) invalidateBooking(queryClient, variables.id);
    },
    onError: (error) => error,
  });
};

type AssignBookingArgs = { id: number | string; model: AssignBookingModel };

const useAssignBooking = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, model }: AssignBookingArgs) => unitOfService.BookingService.assign(id, model),
    onSettled: (response, _error, variables) => {
      if (response && response.status === 200) invalidateBooking(queryClient, variables.id);
    },
    onError: (error) => error,
  });
};

type ChangeBookingStatusArgs = { id: number | string; model: UpdateBookingStatusModel };

const useChangeBookingStatus = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, model }: ChangeBookingStatusArgs) => unitOfService.BookingService.changeStatus(id, model),
    onSettled: (response, _error, variables) => {
      if (response && response.status === 200) invalidateBooking(queryClient, variables.id);
    },
    onError: (error) => error,
  });
};

const useDeleteBooking = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => unitOfService.BookingService.delete(id),
    onSettled: (response) => {
      if (response && response.status === 200) invalidateBooking(queryClient);
    },
    onError: (error) => error,
  });
};

/** A quote is a POST but changes nothing, so it is a mutation with no invalidation. */
const useQuoteFare = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useMutation({
    mutationFn: (model: FareQuoteModel) => unitOfService.BookingService.quoteFare(model),
    onError: (error) => error,
  });
};

export {
  useCreateBooking,
  useGetAllBookings,
  useGetBookingById,
  useGetBookingSummary,
  useUpdateBooking,
  useAssignBooking,
  useChangeBookingStatus,
  useDeleteBooking,
  useQuoteFare,
};
