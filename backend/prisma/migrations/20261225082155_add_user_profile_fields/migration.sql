-- AlterTable
ALTER TABLE "AdminUser" ADD COLUMN     "city" TEXT,
ADD COLUMN     "consent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "consentAt" TIMESTAMP(3),
ADD COLUMN     "mobile" TEXT,
ADD COLUMN     "organisation" TEXT;
