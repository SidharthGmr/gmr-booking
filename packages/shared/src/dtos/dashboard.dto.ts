import { BookingStatus } from '../enums';
import { IBooking } from '../models/booking.model';

export interface DashboardTotalsDto {
  customers: number;
  drivers: number;
  verifiedDrivers: number;
  pendingDrivers: number;
  onlineDrivers: number;
  vehicles: number;
  bookings: number;
  activeBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  revenue: number;
  pendingPayments: number;
  averageRating: number;
}

export interface DashboardTrendPointDto {
  /** YYYY-MM-DD */
  date: string;
  bookings: number;
  completed: number;
  revenue: number;
}

export interface DashboardTopDriverDto {
  driverId: string;
  name: string;
  totalRides: number;
  averageRating: number;
}

export interface DashboardStatsDto {
  totals: DashboardTotalsDto;
  bookingsByStatus: Record<BookingStatus, number>;
  trend: DashboardTrendPointDto[];
  topDrivers: DashboardTopDriverDto[];
  ratingDistribution: { rating: number; count: number }[];
  recentBookings: IBooking[];
}
