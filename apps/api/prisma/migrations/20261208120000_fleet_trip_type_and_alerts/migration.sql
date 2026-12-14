-- CreateEnum
CREATE TYPE "FleetTripType" AS ENUM ('ONE_WAY', 'ROUND_TRIP');

-- CreateEnum
CREATE TYPE "FleetReturnState" AS ENUM ('RETURNING_EMPTY', 'RETURN_BOOKED', 'BACK_AT_BASE');

-- CreateEnum
CREATE TYPE "AdminAlertType" AS ENUM ('FLEET_RETURNING_EMPTY');

-- AlterTable
ALTER TABLE "fleet_bookings" ADD COLUMN     "completed_at" TIMESTAMP(3),
ADD COLUMN     "driver_token" VARCHAR(64),
ADD COLUMN     "dropped_at" TIMESTAMP(3),
ADD COLUMN     "return_at" TIMESTAMP(3),
ADD COLUMN     "return_booking_id" UUID,
ADD COLUMN     "return_state" "FleetReturnState",
ADD COLUMN     "return_state_at" TIMESTAMP(3),
ADD COLUMN     "started_at" TIMESTAMP(3),
ADD COLUMN     "trip_type" "FleetTripType" NOT NULL DEFAULT 'ONE_WAY';

-- Backfill trip-link tokens for existing bookings, then require them
UPDATE "fleet_bookings" SET "driver_token" = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') WHERE "driver_token" IS NULL;
ALTER TABLE "fleet_bookings" ALTER COLUMN "driver_token" SET NOT NULL;

-- CreateTable
CREATE TABLE "admin_alerts" (
    "id" UUID NOT NULL,
    "type" "AdminAlertType" NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "message" VARCHAR(500) NOT NULL,
    "fleet_booking_id" UUID,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_alerts_read_at_created_at_idx" ON "admin_alerts"("read_at", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "fleet_bookings_driver_token_key" ON "fleet_bookings"("driver_token");

-- CreateIndex
CREATE UNIQUE INDEX "fleet_bookings_return_booking_id_key" ON "fleet_bookings"("return_booking_id");

-- CreateIndex
CREATE INDEX "fleet_bookings_return_state_idx" ON "fleet_bookings"("return_state");

-- AddForeignKey
ALTER TABLE "fleet_bookings" ADD CONSTRAINT "fleet_bookings_return_booking_id_fkey" FOREIGN KEY ("return_booking_id") REFERENCES "fleet_bookings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_alerts" ADD CONSTRAINT "admin_alerts_fleet_booking_id_fkey" FOREIGN KEY ("fleet_booking_id") REFERENCES "fleet_bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

