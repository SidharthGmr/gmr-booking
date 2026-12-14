import { UserRole } from '@taxi/shared';

/** Identity attached to `req.user` by the authentication middleware. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}
