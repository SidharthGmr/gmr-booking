/**
 * The realtime contract, shared by the API's socket gateway and the browser client.
 *
 * Both ends import these names rather than typing the strings, so a renamed event is a
 * compile error on the side that forgot rather than a channel that silently goes quiet.
 *
 * Nothing here is a substitute for the REST call that follows: a payload carries enough to
 * raise a toast and to know which React Query key is now stale, and the screen refetches the
 * authoritative record. That keeps a dropped socket from showing a rider something the API
 * would disagree with.
 */

import type { NotificationType } from '../enum/notification-type.enum';

export const RealtimeEventEnum = {
  /** Server -> client: a notification row was just written for this user. */
  NotificationNew: 'notification:new',
  /** Server -> drivers: an open booking they are eligible to claim. */
  RideRequested: 'ride:requested',
  /** Server -> customer/driver/admins: a booking moved along its lifecycle. */
  RideUpdated: 'ride:updated',
  /** Server -> client, once per connection: the handshake was accepted. */
  Ready: 'realtime:ready',
} as const;

export type RealtimeEvent = (typeof RealtimeEventEnum)[keyof typeof RealtimeEventEnum];

/** The steps a ride is announced at. Mirrors the API's RideEventNotice. */
export type RideLifecycleEvent = 'ACCEPTED' | 'ARRIVED' | 'STARTED' | 'COMPLETED' | 'CANCELLED';

/** What the bell needs to show a line without waiting for the list to refetch. */
export interface RealtimeNotificationPayload {
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  metadata: Record<string, unknown> | null;
  /** ISO string: the payload crosses the wire as JSON. */
  createdAt: string;
}

/** A new open request, pushed to every driver who could take it. */
export interface RideRequestedPayload {
  bookingId: number;
  bookingNumber: string;
  vehicleTypeId: number;
  vehicleTypeName: string;
  pickupAddress: string | null;
  pickupAt: string;
}

/** A booking that moved: accepted, arrived, started, completed or cancelled. */
export interface RideUpdatedPayload {
  bookingId: number;
  bookingNumber: string;
  event: RideLifecycleEvent;
  driverName?: string | null;
  registrationNumber?: string | null;
  totalFare?: number | null;
  reason?: string | null;
}

/** Told on connect so the client can log which identity the socket actually bound to. */
export interface RealtimeReadyPayload {
  userId: string;
  role: string;
}

/** The server-to-client map, for a typed `io.on(...)` on both ends. */
export interface RealtimeServerEvents {
  [RealtimeEventEnum.NotificationNew]: (payload: RealtimeNotificationPayload) => void;
  [RealtimeEventEnum.RideRequested]: (payload: RideRequestedPayload) => void;
  [RealtimeEventEnum.RideUpdated]: (payload: RideUpdatedPayload) => void;
  [RealtimeEventEnum.Ready]: (payload: RealtimeReadyPayload) => void;
}

/** One room per person. Every emit in this app is addressed to people, not to broadcast. */
export const userRoom = (userId: string): string => `user:${userId}`;

/** One room per role, for anything the whole back office should see. */
export const roleRoom = (role: string): string => `role:${role}`;
