import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, validateShareTarget } from "@/lib/access";
import { loadDocumentForUser } from "@/lib/documents";
import { shareSchema, updateShareRoleSchema } from "@/lib/validation";
import { handleRouteError, jsonError, readJson } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** Grant access to another user by email with EDITOR or VIEWER role. Owner only. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);
    if (!can(role, "share")) return jsonError("Only the owner can share this document", 403);

    const { email, role: shareRole } = shareSchema.parse(await readJson(req));
    const target = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, email: true } });
    const error = validateShareTarget({
      ownerId: doc.ownerId,
      targetUserId: target?.id ?? null,
      alreadySharedWith: doc.shares.map((s) => s.userId),
    });
    if (error) return jsonError(error, 400);

    await prisma.documentShare.create({
      data: { documentId: id, userId: target!.id, role: shareRole },
    });
    return NextResponse.json({ user: target, role: shareRole }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Update an existing collaborator's role (EDITOR <-> VIEWER). Owner only. */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);
    if (!can(role, "share")) return jsonError("Only the owner can change sharing permissions", 403);

    const { userId, role: nextRole } = updateShareRoleSchema.parse(await readJson(req));
    const updated = await prisma.documentShare.updateMany({
      where: { documentId: id, userId },
      data: { role: nextRole },
    });
    if (updated.count === 0) return jsonError("Share record not found", 404);
    return NextResponse.json({ userId, role: nextRole });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Revoke access: owner can remove anyone; a collaborator can remove themselves. */
export async function DELETE(req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const userId = new URL(req.url).searchParams.get("userId");
    if (!userId) return jsonError("userId is required", 400);

    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);
    if (!can(role, "share") && userId !== user.id) {
      return jsonError("Only the owner can change sharing", 403);
    }
    await prisma.documentShare.deleteMany({ where: { documentId: id, userId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
