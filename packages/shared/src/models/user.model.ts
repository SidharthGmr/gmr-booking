import { UserRole, UserStatus } from '../enums';

/** ISO-8601 timestamp as serialised over the wire. */
export type ISODateString = string;

export interface IUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Minimal contact card used when embedding a person inside another resource. */
export interface IContact {
  id: string;
  name: string;
  email: string;
  phone: string;
}
