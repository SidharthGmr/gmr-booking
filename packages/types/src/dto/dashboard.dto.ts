/** The counts across the top of the admin dashboard. */
export interface AdminDashboardDto {
  customers: {
    total: number;
    /** Accounts that can currently sign in. */
    active: number;
    /** Registered within the last 30 days. */
    newThisMonth: number;
  };
  drivers: {
    total: number;
    verified: number;
    pending: number;
    rejected: number;
    online: number;
  };
  fleet: {
    vehicles: number;
    activeVehicles: number;
    vehicleTypes: number;
  };
  bookings: {
    total: number;
    /** Open: requested, confirmed, accepted, arrived or under way. */
    active: number;
    completed: number;
    cancelled: number;
    today: number;
  };
  payments: {
    collected: number;
    outstanding: number;
    paidCount: number;
    unpaidCount: number;
  };
  reviews: {
    total: number;
    averageRating: number | null;
  };
  /** Bookings per day for the last 14 days, oldest first - the dashboard's chart. */
  activity: BookingActivityPointDto[];
}

export interface BookingActivityPointDto {
  /** ISO date, no time: one point per calendar day. */
  date: string;
  created: number;
  completed: number;
  cancelled: number;
}

/** The admin reports screen: the same facts grouped for reading rather than for a tile. */
export interface AdminReportDto {
  range: { from: Date | string; to: Date | string };
  bookings: {
    total: number;
    completed: number;
    cancelled: number;
    noShow: number;
    /** Completed as a percentage of everything raised in the range, 0 - 100. */
    completionRate: number;
  };
  revenue: {
    /** Total fare on completed rides, whether or not the cash has been taken. */
    billed: number;
    collected: number;
    outstanding: number;
    /** Billed divided by completed rides. */
    averageFare: number;
  };
  topDrivers: DriverPerformanceDto[];
  byVehicleType: VehicleTypePerformanceDto[];
}

export interface DriverPerformanceDto {
  driverId: number;
  driverName: string;
  completedTrips: number;
  cancelledTrips: number;
  revenue: number;
  averageRating: number | null;
  reviewCount: number;
}

export interface VehicleTypePerformanceDto {
  vehicleTypeId: number;
  name: string;
  bookings: number;
  completed: number;
  revenue: number;
}

/** The customer dashboard's own figures - their rides, not the business's. */
export interface CustomerDashboardDto {
  totalRides: number;
  completedRides: number;
  cancelledRides: number;
  totalSpent: number;
  /** Outstanding cash across rides that are finished but unpaid. */
  outstanding: number;
  /** The ride still running, if any. */
  activeBookingId: number | null;
}
