-- CreateEnum
CREATE TYPE "FleetBookingType" AS ENUM ('FULL_DAY', 'TIME_SLOT');

-- CreateEnum
CREATE TYPE "FleetBookingStatus" AS ENUM ('CONFIRMED', 'ONGOING', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "fleet_drivers" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "license_number" VARCHAR(40) NOT NULL,
    "license_expiry" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "notes" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fleet_drivers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fleet_cars" (
    "id" UUID NOT NULL,
    "make" VARCHAR(50) NOT NULL,
    "model" VARCHAR(50) NOT NULL,
    "year" INTEGER NOT NULL,
    "color" VARCHAR(30) NOT NULL,
    "plate_number" VARCHAR(20) NOT NULL,
    "type" "VehicleType" NOT NULL DEFAULT 'SEDAN',
    "seats" INTEGER NOT NULL DEFAULT 4,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "default_driver_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fleet_cars_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fleet_bookings" (
    "id" UUID NOT NULL,
    "booking_number" VARCHAR(20) NOT NULL,
    "car_id" UUID NOT NULL,
    "driver_id" UUID NOT NULL,
    "customer_name" VARCHAR(100) NOT NULL,
    "customer_phone" VARCHAR(20) NOT NULL,
    "from_address" VARCHAR(300) NOT NULL,
    "from_lat" DOUBLE PRECISION,
    "from_lng" DOUBLE PRECISION,
    "to_address" VARCHAR(300) NOT NULL,
    "to_lat" DOUBLE PRECISION,
    "to_lng" DOUBLE PRECISION,
    "booking_date" DATE NOT NULL,
    "type" "FleetBookingType" NOT NULL,
    "start_at" TIMESTAMP(3),
    "end_at" TIMESTAMP(3),
    "price" DECIMAL(10,2) NOT NULL,
    "notes" VARCHAR(500),
    "status" "FleetBookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "cancellation_reason" VARCHAR(300),
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fleet_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fleet_drivers_phone_key" ON "fleet_drivers"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "fleet_drivers_license_number_key" ON "fleet_drivers"("license_number");

-- CreateIndex
CREATE UNIQUE INDEX "fleet_cars_plate_number_key" ON "fleet_cars"("plate_number");

-- CreateIndex
CREATE UNIQUE INDEX "fleet_bookings_booking_number_key" ON "fleet_bookings"("booking_number");

-- CreateIndex
CREATE INDEX "fleet_bookings_car_id_booking_date_idx" ON "fleet_bookings"("car_id", "booking_date");

-- CreateIndex
CREATE INDEX "fleet_bookings_driver_id_booking_date_idx" ON "fleet_bookings"("driver_id", "booking_date");

-- CreateIndex
CREATE INDEX "fleet_bookings_booking_date_status_idx" ON "fleet_bookings"("booking_date", "status");

-- AddForeignKey
ALTER TABLE "fleet_cars" ADD CONSTRAINT "fleet_cars_default_driver_id_fkey" FOREIGN KEY ("default_driver_id") REFERENCES "fleet_drivers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_bookings" ADD CONSTRAINT "fleet_bookings_car_id_fkey" FOREIGN KEY ("car_id") REFERENCES "fleet_cars"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_bookings" ADD CONSTRAINT "fleet_bookings_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "fleet_drivers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_bookings" ADD CONSTRAINT "fleet_bookings_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
