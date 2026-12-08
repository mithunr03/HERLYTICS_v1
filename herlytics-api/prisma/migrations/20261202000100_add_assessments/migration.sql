-- AlterTable
ALTER TABLE "audit_logs" ADD COLUMN "assessmentId" TEXT;

-- CreateTable
CREATE TABLE "assessment_submissions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "schemaVersion" TEXT NOT NULL DEFAULT '2023-monash-v1',
    "scoringVersion" TEXT NOT NULL DEFAULT '1.0.0',
    "encryptedAnswers" TEXT NOT NULL,

    CONSTRAINT "assessment_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "risk_results" (
    "id" TEXT NOT NULL,
    "assessmentId" TEXT NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scoringVersion" TEXT NOT NULL DEFAULT '1.0.0',
    "screeningCategory" TEXT NOT NULL,
    "riskCategory" TEXT NOT NULL,
    "numericScore" INTEGER NOT NULL,
    "disclaimer" TEXT NOT NULL,
    "encryptedResult" TEXT NOT NULL,

    CONSTRAINT "risk_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "assessment_submissions_userId_submittedAt_idx" ON "assessment_submissions"("userId", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "risk_results_assessmentId_key" ON "risk_results"("assessmentId");

-- CreateIndex
CREATE INDEX "audit_logs_assessmentId_idx" ON "audit_logs"("assessmentId");

-- AddForeignKey
ALTER TABLE "assessment_submissions" ADD CONSTRAINT "assessment_submissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_results" ADD CONSTRAINT "risk_results_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "assessment_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "assessment_submissions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
