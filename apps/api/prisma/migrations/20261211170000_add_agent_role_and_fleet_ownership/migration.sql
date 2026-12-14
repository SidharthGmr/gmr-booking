-- Agents run their own sub-fleet: new role plus an owner on every fleet row.
-- agent_id NULL = the house fleet managed by admins (all existing rows).
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'AGENT';

ALTER TABLE "fleet_drivers" ADD COLUMN "agent_id" UUID;
ALTER TABLE "fleet_cars" ADD COLUMN "agent_id" UUID;
ALTER TABLE "fleet_bookings" ADD COLUMN "agent_id" UUID;

ALTER TABLE "fleet_drivers" ADD CONSTRAINT "fleet_drivers_agent_id_fkey"
  FOREIGN KEY ("agent_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "fleet_cars" ADD CONSTRAINT "fleet_cars_agent_id_fkey"
  FOREIGN KEY ("agent_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "fleet_bookings" ADD CONSTRAINT "fleet_bookings_agent_id_fkey"
  FOREIGN KEY ("agent_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "fleet_drivers_agent_id_idx" ON "fleet_drivers"("agent_id");
CREATE INDEX "fleet_cars_agent_id_idx" ON "fleet_cars"("agent_id");
CREATE INDEX "fleet_bookings_agent_id_idx" ON "fleet_bookings"("agent_id");
