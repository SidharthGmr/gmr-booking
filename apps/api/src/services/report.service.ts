import { AdminDashboardDto, AdminReportDto, CustomerDashboardDto, ReportFilterParams } from "@cms/types";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { IReportService } from "./interfaces/Ireport.service";

/**
 * Dashboards and reports.
 *
 * Thin over the repository on purpose: the aggregation belongs in SQL, and a service that
 * re-derived it in memory would be a second, slower answer to the same question.
 */
@injectable()
export class ReportService implements IReportService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) {}

  async getAdminDashboard(): Promise<AdminDashboardDto> {
    return this.unitOfWork.Report.getAdminDashboard();
  }

  async getAdminReport(filters?: ReportFilterParams): Promise<AdminReportDto> {
    return this.unitOfWork.Report.getAdminReport(filters);
  }

  async getCustomerDashboard(customerId: string): Promise<CustomerDashboardDto> {
    return this.unitOfWork.Report.getCustomerDashboard(customerId);
  }
}
