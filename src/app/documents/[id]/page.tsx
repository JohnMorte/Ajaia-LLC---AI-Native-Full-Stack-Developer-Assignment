import Link from "next/link";
import { redirect } from "next/navigation";
import type { Content } from "@tiptap/react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { loadDocumentForUser } from "@/lib/documents";
import { DocumentEditor } from "@/components/DocumentEditor";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/");

  const { id } = await params;
  const [{ doc, role }, allUsers] = await Promise.all([
    loadDocumentForUser(id, currentUser.id),
    prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!doc || !role) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <h1 className="text-xl font-semibold text-slate-900 mb-2">Document not accessible</h1>
          <p className="text-sm text-slate-600 mb-6">
            This document either does not exist or has not been shared with{" "}
            <span className="font-medium">{currentUser.email}</span>.
          </p>
          <Link
            href="/"
            className="inline-block px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Back to documents
          </Link>
        </div>
      </div>
    );
  }

  return (
    <DocumentEditor
      doc={{
        id: doc.id,
        title: doc.title,
        content: doc.content as Content,
        updatedAt: doc.updatedAt.toISOString(),
        owner: doc.owner,
        shares: doc.shares.map((s) => ({ user: s.user, role: s.role })),
      }}
      role={role}
      currentUser={currentUser}
      allUsers={allUsers}
    />
  );
}
