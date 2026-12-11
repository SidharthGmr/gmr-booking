import { AdminDashboardDto, AdminReportDto, CustomResponse, CustomerDashboardDto, ReportFilterParams } from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseDateQuery, parseIntQuery } from '../utils/query.util';

export class ReportController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  getAdminDashboard = async (_req: Request, res: Response): Promise<Response<CustomResponse<AdminDashboardDto>>> => {
    const data = await this.unitOfService.Report.getAdminDashboard();
    return res.status(200).json({ success: true, message: 'Dashboard fetched successfully', data });
  };

  getAdminReport = async (req: Request, res: Response): Promise<Response<CustomResponse<AdminReportDto>>> => {
    const filters: ReportFilterParams = Object.fromEntries(
      Object.entries({
        from: parseDateQuery(req.query['from']),
        to: parseDateQuery(req.query['to']),
        driverId: parseIntQuery(req.query['driverId']),
        vehicleTypeId: parseIntQuery(req.query['vehicleTypeId']),
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.Report.getAdminReport(filters);
    return res.status(200).json({ success: true, message: 'Report fetched successfully', data });
  };

  // The customer id comes from the session, never from the query: a dashboard that took an
  // id would let any signed-in rider read another's spending.
  getCustomerDashboard = async (req: Request, res: Response): Promise<Response<CustomResponse<CustomerDashboardDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Report.getCustomerDashboard(userId);
    return res.status(200).json({ success: true, message: 'Dashboard fetched successfully', data });
  };
}
