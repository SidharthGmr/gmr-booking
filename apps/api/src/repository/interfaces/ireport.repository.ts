import { AdminDashboardDto, AdminReportDto, BookingActivityPointDto, CustomerDashboardDto, ReportFilterParams } from "@cms/types";

export interface IReportRepository {
  /** Every figure on the admin dashboard, in one call. */
  getAdminDashboard(): Promise<AdminDashboardDto>;
  /** Bookings created, completed and cancelled per day, with no gaps. */
  getActivity(days: number): Promise<BookingActivityPointDto[]>;
  getAdminReport(filters?: ReportFilterParams): Promise<AdminReportDto>;
  /** One customer's own figures. */
  getCustomerDashboard(customerId: string): Promise<CustomerDashboardDto>;
}
