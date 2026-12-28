-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "SessionStatus" ADD VALUE 'REQUESTED';
ALTER TYPE "SessionStatus" ADD VALUE 'STAFF_ASSIGNED';
ALTER TYPE "SessionStatus" ADD VALUE 'IN_PROGRESS';
ALTER TYPE "SessionStatus" ADD VALUE 'COMPLETION_UPLOADED';
ALTER TYPE "SessionStatus" ADD VALUE 'COMPLETED';

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "assignedStaffId" TEXT,
ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "completionImages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "completionNotes" TEXT;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_assignedStaffId_fkey" FOREIGN KEY ("assignedStaffId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
