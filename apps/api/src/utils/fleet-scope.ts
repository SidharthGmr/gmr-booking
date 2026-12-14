import { UserRole } from '@taxi/shared';
import { AuthUser } from '../interfaces/common/auth-user.interface';

/**
 * Fleet rows are owned: `agentId` null is the house fleet (admins'), otherwise
 * the owning agent's user id. Admins work across every fleet; an agent only
 * within their own.
 */

/** Repository list filter: the agent's id, or undefined for admins (no filter). */
export const fleetScopeOf = (actor: AuthUser): string | undefined =>
  actor.role === UserRole.AGENT ? actor.id : undefined;

/** The owner a row created by `actor` gets. */
export const fleetOwnerOf = (actor: AuthUser): string | null =>
  actor.role === UserRole.AGENT ? actor.id : null;

/** True when `actor` may see or touch a row owned by `agentId`. */
export const inFleetScope = (actor: AuthUser, agentId: string | null): boolean =>
  actor.role !== UserRole.AGENT || agentId === actor.id;
