import { AdminDashboardDto, AdminReportDto, CustomerDashboardDto, ReportFilterParams } from "@cms/types";

export interface IReportService {
  getAdminDashboard(): Promise<AdminDashboardDto>;
  getAdminReport(filters?: ReportFilterParams): Promise<AdminReportDto>;
  /** One customer's own figures, scoped by the session rather than by a query parameter. */
  getCustomerDashboard(customerId: string): Promise<CustomerDashboardDto>;
}
