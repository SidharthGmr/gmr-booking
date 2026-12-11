-- Own fleet: cars the company owns, drivers it employs, and counter rentals.
--
-- Purely additive: three new tables, two new enums, two new values on NotificationType.
-- Nothing existing is altered or dropped, so this is safe to run against a live database.

-- CreateEnum
CREATE TYPE "FleetTripType" AS ENUM ('ONE_WAY', 'ROUND_TRIP');

-- CreateEnum
CREATE TYPE "FleetBookingStatus" AS ENUM ('CONFIRMED', 'ON_TRIP', 'COMPLETED', 'CANCELLED');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'FLEET_RETURNING_EMPTY';
ALTER TYPE "NotificationType" ADD VALUE 'FLEET_BACK_AT_BASE';

-- CreateTable
CREATE TABLE "FleetDriver" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "licenseNumber" TEXT NOT NULL,
    "licenseExpiry" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "FleetDriver_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FleetCar" (
    "id" SERIAL NOT NULL,
    "registrationNumber" TEXT NOT NULL,
    "make" TEXT,
    "model" TEXT,
    "manufactureYear" INTEGER,
    "color" TEXT,
    "seatingCapacity" INTEGER NOT NULL DEFAULT 4,
    "vehicleTypeId" INTEGER,
    "defaultDriverId" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "FleetCar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FleetBooking" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "status" "FleetBookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "tripType" "FleetTripType" NOT NULL DEFAULT 'ONE_WAY',
    "carId" INTEGER NOT NULL,
    "driverId" INTEGER NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "fromAddress" TEXT NOT NULL,
    "toAddress" TEXT NOT NULL,
    "bookingDate" TIMESTAMP(3) NOT NULL,
    "isFullDay" BOOLEAN NOT NULL DEFAULT false,
    "slotStart" TIMESTAMP(3) NOT NULL,
    "slotEnd" TIMESTAMP(3) NOT NULL,
    "returnAt" TIMESTAMP(3),
    "price" DECIMAL(10,2) NOT NULL,
    "tripToken" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3),
    "droppedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "notes" TEXT,
    "returningEmptyAt" TIMESTAMP(3),
    "backAtBaseAt" TIMESTAMP(3),
    "returnBookingId" INTEGER,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "FleetBooking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FleetDriver_phone_key" ON "FleetDriver"("phone");
CREATE UNIQUE INDEX "FleetDriver_licenseNumber_key" ON "FleetDriver"("licenseNumber");
CREATE INDEX "FleetDriver_isActive_idx" ON "FleetDriver"("isActive");

CREATE UNIQUE INDEX "FleetCar_registrationNumber_key" ON "FleetCar"("registrationNumber");
CREATE INDEX "FleetCar_isActive_idx" ON "FleetCar"("isActive");
CREATE INDEX "FleetCar_vehicleTypeId_idx" ON "FleetCar"("vehicleTypeId");
CREATE INDEX "FleetCar_defaultDriverId_idx" ON "FleetCar"("defaultDriverId");

CREATE UNIQUE INDEX "FleetBooking_reference_key" ON "FleetBooking"("reference");
CREATE UNIQUE INDEX "FleetBooking_tripToken_key" ON "FleetBooking"("tripToken");
CREATE UNIQUE INDEX "FleetBooking_returnBookingId_key" ON "FleetBooking"("returnBookingId");
CREATE INDEX "FleetBooking_carId_slotStart_slotEnd_idx" ON "FleetBooking"("carId", "slotStart", "slotEnd");
CREATE INDEX "FleetBooking_driverId_slotStart_slotEnd_idx" ON "FleetBooking"("driverId", "slotStart", "slotEnd");
CREATE INDEX "FleetBooking_status_bookingDate_idx" ON "FleetBooking"("status", "bookingDate");
CREATE INDEX "FleetBooking_returningEmptyAt_idx" ON "FleetBooking"("returningEmptyAt");

-- AddForeignKey
ALTER TABLE "FleetCar" ADD CONSTRAINT "FleetCar_vehicleTypeId_fkey" FOREIGN KEY ("vehicleTypeId") REFERENCES "VehicleType"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "FleetCar" ADD CONSTRAINT "FleetCar_defaultDriverId_fkey" FOREIGN KEY ("defaultDriverId") REFERENCES "FleetDriver"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "FleetBooking" ADD CONSTRAINT "FleetBooking_carId_fkey" FOREIGN KEY ("carId") REFERENCES "FleetCar"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FleetBooking" ADD CONSTRAINT "FleetBooking_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "FleetDriver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FleetBooking" ADD CONSTRAINT "FleetBooking_returnBookingId_fkey" FOREIGN KEY ("returnBookingId") REFERENCES "FleetBooking"("id") ON DELETE SET NULL ON UPDATE CASCADE;
