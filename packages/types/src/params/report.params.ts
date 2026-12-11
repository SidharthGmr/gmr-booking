/** The window an admin report covers. Both ends are optional; the service defaults to 30 days. */
export interface ReportFilterParams {
  from?: Date | string | null;
  to?: Date | string | null;
  driverId?: number | null;
  vehicleTypeId?: number | null;
}
