import { IContact, IUser } from '@taxi/shared';
import { SafeUser } from '../database/prisma.includes';
import { toIso } from '../utils/serialize';

/** Explicit field mapping so a full `User` row (with passwordHash) can never leak. */
export const toUserModel = (user: SafeUser): IUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  status: user.status,
  createdAt: toIso(user.createdAt),
  updatedAt: toIso(user.updatedAt),
});

export const toContactModel = (user: IContact): IContact => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
});
