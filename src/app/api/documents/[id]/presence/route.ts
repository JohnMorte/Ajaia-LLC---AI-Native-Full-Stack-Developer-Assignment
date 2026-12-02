import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { loadDocumentForUser } from "@/lib/documents";
import { PRESENCE_TTL_MS } from "@/lib/collaboration";
import { handleRouteError, jsonError } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Lightweight heartbeat presence for serverless deployments (Vercel + Supabase).
 * Records the current user's active timestamp and returns users seen within PRESENCE_TTL_MS.
 */
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);

    const now = new Date();
    const cutoff = new Date(now.getTime() - PRESENCE_TTL_MS);

    await prisma.documentPresence.upsert({
      where: { documentId_userId: { documentId: id, userId: user.id } },
      update: { lastSeenAt: now },
      create: { documentId: id, userId: user.id, lastSeenAt: now },
    });

    const active = await prisma.documentPresence.findMany({
      where: { documentId: id, lastSeenAt: { gte: cutoff } },
      select: {
        lastSeenAt: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { lastSeenAt: "desc" },
    });

    return NextResponse.json({
      activeUsers: active.map((a) => ({
        ...a.user,
        lastSeenAt: a.lastSeenAt.toISOString(),
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
