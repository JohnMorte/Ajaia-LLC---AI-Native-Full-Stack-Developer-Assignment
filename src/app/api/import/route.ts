import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { fileToHtml, ImportError, titleFromFilename } from "@/lib/import";
import { handleRouteError, jsonError } from "@/lib/http";

export const runtime = "nodejs";

/** Upload a .txt / .md / .docx file and turn it into a new editable document. */
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Not signed in", 401);

    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!file || typeof file === "string") return jsonError("Please choose a file to upload.", 400);

    const buffer = Buffer.from(await file.arrayBuffer());
    let html: string;
    try {
      html = await fileToHtml(file.name, buffer);
    } catch (e) {
      if (e instanceof ImportError) return jsonError(e.message, 400);
      throw e;
    }

    // Stored as an HTML string; the editor parses it through its schema and
    // the first save persists the normalized Tiptap JSON.
    const doc = await prisma.document.create({
      data: { title: titleFromFilename(file.name), content: html, ownerId: user.id },
      select: { id: true },
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
