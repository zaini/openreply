-- Each connected Instagram account can send its tracked links from its own
-- domain. Nullable, so existing accounts keep the workspace-wide default.

-- AlterTable
ALTER TABLE "InstagramAccount" ADD COLUMN IF NOT EXISTS "trackedLinkBaseUrl" TEXT;
