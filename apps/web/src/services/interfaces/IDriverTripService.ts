import type { DriverTripAction, IDriverTrip } from '@taxi/shared';

/** Public, no-login endpoints used by the fleet driver's trip page (the URL token is the access key). */
export default interface IDriverTripService {
  get(token: string): Promise<IDriverTrip>;
  act(token: string, action: DriverTripAction): Promise<IDriverTrip>;
}
