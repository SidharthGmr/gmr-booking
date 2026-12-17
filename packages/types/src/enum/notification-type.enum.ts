export type NotificationType =
  | 'USER_REGISTERED'
  | 'CONTACT_MESSAGE_RECEIVED'
  | 'SUBSCRIBER_ADDED'
  | 'PAGE_PUBLISHED'
  | 'POST_PUBLISHED'
  | 'BOOKING_CREATED'
  | 'BOOKING_ASSIGNED'
  | 'BOOKING_CANCELLED'
  | 'BOOKING_COMPLETED'
  | 'BOOKING_ACCEPTED'
  | 'BOOKING_ARRIVED'
  | 'BOOKING_STARTED'
  | 'PAYMENT_COLLECTED'
  | 'REVIEW_SUBMITTED'
  | 'DRIVER_VERIFIED'
  | 'FLEET_RETURNING_EMPTY'
  | 'FLEET_BACK_AT_BASE';

export enum NotificationTypeEnum {
  UserRegistered = 'USER_REGISTERED',
  ContactMessageReceived = 'CONTACT_MESSAGE_RECEIVED',
  SubscriberAdded = 'SUBSCRIBER_ADDED',
  PagePublished = 'PAGE_PUBLISHED',
  PostPublished = 'POST_PUBLISHED',
  BookingCreated = 'BOOKING_CREATED',
  BookingAssigned = 'BOOKING_ASSIGNED',
  BookingCancelled = 'BOOKING_CANCELLED',
  BookingCompleted = 'BOOKING_COMPLETED',
  BookingAccepted = 'BOOKING_ACCEPTED',
  BookingArrived = 'BOOKING_ARRIVED',
  BookingStarted = 'BOOKING_STARTED',
  PaymentCollected = 'PAYMENT_COLLECTED',
  ReviewSubmitted = 'REVIEW_SUBMITTED',
  DriverVerified = 'DRIVER_VERIFIED',
  /** A one-way fleet car has dropped its customer and is driving back empty. */
  FleetReturningEmpty = 'FLEET_RETURNING_EMPTY',
  FleetBackAtBase = 'FLEET_BACK_AT_BASE',
}
