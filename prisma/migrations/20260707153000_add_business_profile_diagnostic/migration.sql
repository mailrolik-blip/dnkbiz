-- DNK MVP 1.53: business profile and diagnostic foundation

CREATE TYPE "BusinessProfileStatus" AS ENUM ('DRAFT', 'COMPLETE');

CREATE TYPE "BusinessDiagnosticStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

CREATE TABLE "BusinessProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "companyName" TEXT,
    "industryKey" TEXT,
    "industryOther" TEXT,
    "businessModelKey" TEXT,
    "employeeRangeKey" TEXT,
    "customerTypeKey" TEXT,
    "geographyScopeKey" TEXT,
    "city" TEXT,
    "website" TEXT,
    "profileStatus" "BusinessProfileStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BusinessDiagnostic" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "businessProfileId" INTEGER NOT NULL,
    "schemaVersion" INTEGER NOT NULL,
    "status" "BusinessDiagnosticStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "answers" JSONB NOT NULL,
    "signals" JSONB,
    "completionPercent" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessDiagnostic_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BusinessProfile_userId_key" ON "BusinessProfile"("userId");
CREATE INDEX "BusinessProfile_profileStatus_updatedAt_idx" ON "BusinessProfile"("profileStatus", "updatedAt");
CREATE INDEX "BusinessDiagnostic_userId_status_updatedAt_idx" ON "BusinessDiagnostic"("userId", "status", "updatedAt");
CREATE INDEX "BusinessDiagnostic_businessProfileId_status_updatedAt_idx" ON "BusinessDiagnostic"("businessProfileId", "status", "updatedAt");

ALTER TABLE "BusinessProfile" ADD CONSTRAINT "BusinessProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BusinessDiagnostic" ADD CONSTRAINT "BusinessDiagnostic_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BusinessDiagnostic" ADD CONSTRAINT "BusinessDiagnostic_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "BusinessProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

