import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { loadDocumentForUser } from "@/lib/documents";
import { createCommentSchema, updateCommentSchema } from "@/lib/validation";
import { handleRouteError, jsonError, readJson } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

const commentSelect = {
  id: true,
  body: true,
  resolved: true,
  createdAt: true,
  author: { select: { id: true, name: true, email: true } },
} as const;

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);

    const comments = await prisma.documentComment.findMany({
      where: { documentId: id },
      orderBy: { createdAt: "desc" },
      select: commentSelect,
    });
    return NextResponse.json({ comments });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Any authorized user (owner, editor, or viewer) can add a comment. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);

    const { body } = createCommentSchema.parse(await readJson(req));
    const comment = await prisma.documentComment.create({
      data: { documentId: id, authorId: user.id, body },
      select: commentSelect,
    });
    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Resolve or reopen a comment (author, editor, or owner). */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);

    const { commentId, resolved } = updateCommentSchema.parse(await readJson(req));
    const existing = await prisma.documentComment.findFirst({
      where: { id: commentId, documentId: id },
    });
    if (!existing) return jsonError("Comment not found", 404);
    if (role === "viewer" && existing.authorId !== user.id) {
      return jsonError("Only the comment author or an editor can resolve this comment", 403);
    }

    const comment = await prisma.documentComment.update({
      where: { id: commentId },
      data: { resolved },
      select: commentSelect,
    });
    return NextResponse.json({ comment });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);
    const { id } = await params;
    const commentId = new URL(req.url).searchParams.get("commentId");
    if (!commentId) return jsonError("commentId is required", 400);

    const { doc, role } = await loadDocumentForUser(id, user.id);
    if (!doc) return jsonError("Document not found", 404);

    const existing = await prisma.documentComment.findFirst({
      where: { id: commentId, documentId: id },
    });
    if (!existing) return jsonError("Comment not found", 404);
    if (role !== "owner" && existing.authorId !== user.id) {
      return jsonError("Only the comment author or document owner can delete this comment", 403);
    }

    await prisma.documentComment.delete({ where: { id: commentId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
