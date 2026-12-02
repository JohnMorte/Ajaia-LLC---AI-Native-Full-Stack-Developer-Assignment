import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { loadDocumentForUser } from "@/lib/documents";
import { restoreVersionSchema } from "@/lib/validation";
import { handleRouteError, jsonError, readJson } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** List version snapshots for a document (newest first). */
export async function GET(_req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);

    const versions = await prisma.documentVersion.findMany({
      where: { documentId: id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        title: true,
        content: true,
        createdAt: true,
        author: { select: { id: true, name: true, email: true } },
      },
    });
    return NextResponse.json({ versions });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Create a manual version snapshot (editors & owner). */
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);
    if (!can(role, "edit")) return jsonError("You don't have permission to save versions", 403);

    const version = await prisma.documentVersion.create({
      data: {
        documentId: id,
        title: doc.title,
        content: doc.content as Prisma.InputJsonValue,
        authorId: user.id,
      },
      select: {
        id: true,
        title: true,
        content: true,
        createdAt: true,
        author: { select: { id: true, name: true, email: true } },
      },
    });
    return NextResponse.json({ version }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Restore a document to a prior version (editors & owner). */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);
    if (!can(role, "edit")) return jsonError("You don't have permission to restore versions", 403);

    const { versionId } = restoreVersionSchema.parse(await readJson(req));
    const version = await prisma.documentVersion.findFirst({
      where: { id: versionId, documentId: id },
    });
    if (!version) return jsonError("Version not found", 404);

    // Save current state before restoring so no work is ever lost.
    await prisma.documentVersion.create({
      data: {
        documentId: id,
        title: doc.title,
        content: doc.content as Prisma.InputJsonValue,
        authorId: user.id,
      },
    });

    const updated = await prisma.document.update({
      where: { id },
      data: {
        title: version.title,
        content: version.content as Prisma.InputJsonValue,
      },
      select: { id: true, title: true, content: true, updatedAt: true },
    });
    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
