-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "advancePaidPaise" INTEGER,
ADD COLUMN     "assignedStaffId" TEXT,
ADD COLUMN     "balancePaidPaise" INTEGER,
ADD COLUMN     "completionImage" TEXT,
ADD COLUMN     "quoteAmountPaise" INTEGER,
ADD COLUMN     "workflowNotes" TEXT,
ADD COLUMN     "workflowStatus" TEXT NOT NULL DEFAULT 'REQUESTED';
