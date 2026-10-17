import { NextRequest, NextResponse } from "next/server";
import { getCurrentWorkspaceId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { normalizeLinkBaseUrl } from "@/lib/tracking/message";
import {
  canManageWorkspace,
  getCurrentWorkspaceContext,
} from "@/lib/workspace-access";

export const runtime = "nodejs";

/**
 * The workspace's connected Instagram accounts — just enough for an account
 * selector. This is a single indexed query, unlike /api/dashboard/stats which
 * runs the full analytics aggregation. Pages that only need the account list
 * (e.g. the inbox) should use this so they aren't gated on heavy stats.
 */
export async function GET() {
  const workspaceId = await getCurrentWorkspaceId();
  if (!workspaceId) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const instagramAccounts = await prisma.instagramAccount.findMany({
    where: { workspaceId },
    orderBy: { connectedAt: "desc" },
    select: { id: true, username: true, instagramId: true, name: true },
  });

  return NextResponse.json({
    success: true,
    data: {
      instagramAccounts,
      selectedInstagramAccountId: instagramAccounts[0]?.id ?? null,
    },
  });
}

/**
 * Update one account's settings. Today that is its tracked link domain, so a
 * workspace running several brands sends each brand's links from its own
 * domain. An empty value clears it back to the instance default.
 */
export async function PATCH(request: NextRequest) {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }
  if (!canManageWorkspace(context.role)) {
    return NextResponse.json(
      { success: false, error: "Only owners and admins can change accounts" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  if (typeof body.instagramAccountId !== "string") {
    return NextResponse.json(
      { success: false, error: "instagramAccountId is required" },
      { status: 400 }
    );
  }

  let trackedLinkBaseUrl: string | null;
  try {
    trackedLinkBaseUrl = normalizeLinkBaseUrl(
      typeof body.trackedLinkBaseUrl === "string" ? body.trackedLinkBaseUrl : null
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Enter a domain like https://go.example.com" },
      { status: 400 }
    );
  }

  const updated = await prisma.instagramAccount.updateMany({
    where: { id: body.instagramAccountId, workspaceId: context.workspaceId },
    data: { trackedLinkBaseUrl },
  });
  if (!updated.count) {
    return NextResponse.json(
      { success: false, error: "Account not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data: { trackedLinkBaseUrl } });
}
