import { ISODateString } from './user.model';

export interface IFareRule {
  id: string;
  name: string;
  baseFare: number;
  perKmRate: number;
  minimumFare: number;
  /** Only one fare rule is active at a time; it prices every new booking. */
  isActive: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}
