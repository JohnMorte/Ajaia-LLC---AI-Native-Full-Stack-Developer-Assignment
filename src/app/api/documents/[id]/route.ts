import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { loadDocumentForUser } from "@/lib/documents";
import { updateDocumentSchema } from "@/lib/validation";
import { shouldCreateAutoSnapshot } from "@/lib/collaboration";
import { handleRouteError, jsonError, readJson } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);
    return NextResponse.json({ ...doc, role });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);
    if (!can(role, "edit")) return jsonError("You don't have permission to edit this document", 403);

    const body = updateDocumentSchema.parse(await readJson(req));
    const updated = await prisma.document.update({
      where: { id },
      data: {
        title: body.title,
        content: body.content as Prisma.InputJsonValue | undefined,
      },
      select: { id: true, title: true, content: true, updatedAt: true },
    });

    // Save a throttled version snapshot (at most once per minute) without ever blocking/failing the save.
    try {
      const latest = await prisma.documentVersion.findFirst({
        where: { documentId: id },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });
      if (shouldCreateAutoSnapshot(latest?.createdAt ?? null)) {
        await prisma.documentVersion.create({
          data: {
            documentId: id,
            title: updated.title,
            content: updated.content as Prisma.InputJsonValue,
            authorId: user.id,
          },
        });
      }
    } catch (snapErr) {
      console.error("Auto-snapshot skipped:", snapErr);
    }

    return NextResponse.json({ id: updated.id, title: updated.title, updatedAt: updated.updatedAt });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);
    if (!can(role, "delete")) return jsonError("Only the owner can delete this document", 403);
    await prisma.document.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
