-- AlterTable
ALTER TABLE "FleetCar" ADD COLUMN     "ownerId" TEXT;

-- AlterTable
ALTER TABLE "FleetDriver" ADD COLUMN     "ownerId" TEXT;

-- CreateIndex
CREATE INDEX "FleetCar_ownerId_idx" ON "FleetCar"("ownerId");

-- CreateIndex
CREATE INDEX "FleetDriver_ownerId_idx" ON "FleetDriver"("ownerId");
