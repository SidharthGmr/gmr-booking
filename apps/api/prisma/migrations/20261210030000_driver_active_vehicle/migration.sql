-- AlterTable
ALTER TABLE "Vehicle" ADD COLUMN     "isActiveForDriver" BOOLEAN NOT NULL DEFAULT false;


-- Backfill: each driver's single active cab (the oldest ACTIVE one) becomes their active
-- vehicle, so existing drivers keep accepting rides without a setup step.
UPDATE "Vehicle" v
SET "isActiveForDriver" = true
WHERE v."deletedAt" IS NULL
  AND v."status" = 'ACTIVE'
  AND v."driverId" IS NOT NULL
  AND v."id" = (
    SELECT MIN(v2."id") FROM "Vehicle" v2
    WHERE v2."driverId" = v."driverId" AND v2."deletedAt" IS NULL AND v2."status" = 'ACTIVE'
  );
