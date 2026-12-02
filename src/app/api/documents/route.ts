import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createDocumentSchema, EMPTY_DOC } from "@/lib/validation";
import { handleRouteError, jsonError, readJson } from "@/lib/http";

const listSelect = {
  id: true,
  title: true,
  updatedAt: true,
  owner: { select: { id: true, name: true, email: true } },
  _count: { select: { shares: true } },
} as const;

/** List documents visible to the current user, split into owned vs shared-with-me. */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);

    const [owned, shared] = await Promise.all([
      prisma.document.findMany({ where: { ownerId: user.id }, select: listSelect, orderBy: { updatedAt: "desc" } }),
      prisma.document.findMany({
        where: { shares: { some: { userId: user.id } } },
        select: listSelect,
        orderBy: { updatedAt: "desc" },
      }),
    ]);
    return NextResponse.json({ owned, shared });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);

    const body = createDocumentSchema.parse(await readJson(req).catch(() => ({})));
    const doc = await prisma.document.create({
      data: {
        title: body.title ?? "Untitled document",
        content: (body.content ?? EMPTY_DOC) as Prisma.InputJsonValue,
        ownerId: user.id,
      },
      select: { id: true },
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
