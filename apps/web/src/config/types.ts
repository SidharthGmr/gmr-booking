/** IoC service identifiers — one symbol per resolvable contract. */
export const TYPES = {
  IHttpService: Symbol.for('IHttpService'),
  IAuthService: Symbol.for('IAuthService'),
  IBookingService: Symbol.for('IBookingService'),
  IDashboardService: Symbol.for('IDashboardService'),
  IDriverService: Symbol.for('IDriverService'),
  IDriverTripService: Symbol.for('IDriverTripService'),
  IFareService: Symbol.for('IFareService'),
  IFleetService: Symbol.for('IFleetService'),
  IGeocodingService: Symbol.for('IGeocodingService'),
  IPaymentService: Symbol.for('IPaymentService'),
  IReviewService: Symbol.for('IReviewService'),
  IRoutingService: Symbol.for('IRoutingService'),
  IUserService: Symbol.for('IUserService'),
  IVehicleService: Symbol.for('IVehicleService'),
  IUnitOfService: Symbol.for('IUnitOfService'),
} as const;
