-- Additive only, deliberately.
--
-- The application no longer reads or writes `FleetBooking.notes`, but dropping a column
-- cannot be undone and this migration runs against a production database whose contents
-- have not been checked. The column stays where it is, costing nothing, and gets its own
-- migration once it is confirmed empty.
--
-- Being additive also means there is no window during the release where the running code
-- and the schema disagree: the old build never knew about these columns, and the new one
-- never asks for `notes`. Either can serve traffic while the other is rolling out.

-- AlterTable
ALTER TABLE "FleetBooking" ADD COLUMN     "advanceAmount" DECIMAL(10,2),
ADD COLUMN     "fromLatitude" DECIMAL(10,7),
ADD COLUMN     "fromLongitude" DECIMAL(10,7),
ADD COLUMN     "toLatitude" DECIMAL(10,7),
ADD COLUMN     "toLongitude" DECIMAL(10,7);
