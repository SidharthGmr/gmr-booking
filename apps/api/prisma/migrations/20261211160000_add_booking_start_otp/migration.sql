-- Add the one-time start code set when the driver arrives at pickup.
ALTER TABLE "bookings" ADD COLUMN "start_otp" VARCHAR(4);
