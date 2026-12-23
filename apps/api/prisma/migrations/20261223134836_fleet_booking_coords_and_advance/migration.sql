/*
  Warnings:

  - You are about to drop the column `notes` on the `FleetBooking` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "FleetBooking" DROP COLUMN "notes",
ADD COLUMN     "advanceAmount" DECIMAL(10,2),
ADD COLUMN     "fromLatitude" DECIMAL(10,7),
ADD COLUMN     "fromLongitude" DECIMAL(10,7),
ADD COLUMN     "toLatitude" DECIMAL(10,7),
ADD COLUMN     "toLongitude" DECIMAL(10,7);
