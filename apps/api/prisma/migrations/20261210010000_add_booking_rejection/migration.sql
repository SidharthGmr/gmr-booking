-- CreateTable
CREATE TABLE "BookingRejection" (
    "id" SERIAL NOT NULL,
    "bookingId" INTEGER NOT NULL,
    "driverId" INTEGER NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingRejection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BookingRejection_driverId_createdAt_idx" ON "BookingRejection"("driverId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "BookingRejection_bookingId_driverId_key" ON "BookingRejection"("bookingId", "driverId");

-- AddForeignKey
ALTER TABLE "BookingRejection" ADD CONSTRAINT "BookingRejection_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRejection" ADD CONSTRAINT "BookingRejection_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

