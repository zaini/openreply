-- AlterTable
ALTER TABLE "DmLog" ADD COLUMN IF NOT EXISTS "threadId" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DmLog_automationId_threadId_idx" ON "DmLog"("automationId", "threadId");
