import type {
  BookingListParams,
  DashboardParams,
  DriverListParams,
  FareEstimateRequestDto,
  FareRuleListParams,
  FleetBookingListParams,
  FleetCarListParams,
  FleetDriverListParams,
  PaymentListParams,
  ReviewListParams,
  UserListParams,
  VehicleListParams,
} from '@taxi/shared';

/** Central query-key factory — keeps cache invalidation predictable. */
export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  users: {
    all: ['users'] as const,
    list: (params: UserListParams) => ['users', 'list', params] as const,
    detail: (id: string) => ['users', 'detail', id] as const,
  },
  drivers: {
    all: ['drivers'] as const,
    me: ['drivers', 'me'] as const,
    stats: ['drivers', 'me', 'stats'] as const,
    list: (params: DriverListParams) => ['drivers', 'list', params] as const,
    detail: (id: string) => ['drivers', 'detail', id] as const,
  },
  vehicles: {
    all: ['vehicles'] as const,
    mine: ['vehicles', 'mine'] as const,
    list: (params: VehicleListParams) => ['vehicles', 'list', params] as const,
  },
  fares: {
    all: ['fares'] as const,
    active: ['fares', 'active'] as const,
    list: (params: FareRuleListParams) => ['fares', 'list', params] as const,
    estimate: (dto: FareEstimateRequestDto) => ['fares', 'estimate', dto] as const,
  },
  bookings: {
    all: ['bookings'] as const,
    active: ['bookings', 'active'] as const,
    mine: (params: BookingListParams) => ['bookings', 'mine', params] as const,
    driver: (params: BookingListParams) => ['bookings', 'driver', params] as const,
    requests: ['bookings', 'requests'] as const,
    list: (params: BookingListParams) => ['bookings', 'list', params] as const,
    detail: (id: string) => ['bookings', 'detail', id] as const,
  },
  payments: {
    all: ['payments'] as const,
    mine: (params: PaymentListParams) => ['payments', 'mine', params] as const,
    list: (params: PaymentListParams) => ['payments', 'list', params] as const,
  },
  reviews: {
    all: ['reviews'] as const,
    mine: (params: ReviewListParams) => ['reviews', 'mine', params] as const,
    summary: ['reviews', 'mine', 'summary'] as const,
    list: (params: ReviewListParams) => ['reviews', 'list', params] as const,
  },
  dashboard: {
    stats: (params: DashboardParams) => ['dashboard', 'stats', params] as const,
  },
  fleet: {
    all: ['fleet'] as const,
    drivers: (params: FleetDriverListParams) => ['fleet', 'drivers', params] as const,
    cars: (params: FleetCarListParams) => ['fleet', 'cars', params] as const,
    bookings: (params: FleetBookingListParams) => ['fleet', 'bookings', params] as const,
    availability: (date: string) => ['fleet', 'availability', date] as const,
    alerts: ['fleet', 'alerts'] as const,
  },
};
