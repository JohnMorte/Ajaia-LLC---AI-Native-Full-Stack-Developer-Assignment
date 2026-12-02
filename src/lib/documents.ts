import { prisma } from "./prisma";
import { getAccessRole, type AccessRole } from "./access";

/** Load a document with what's needed for access checks. Returns null role when no access. */
export async function loadDocumentForUser(id: string, userId: string) {
  const doc = await prisma.document.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      shares: { include: { user: { select: { id: true, name: true, email: true } } } },
    },
  });
  if (!doc) return { doc: null, role: null as AccessRole };
  const role = getAccessRole(doc, userId);
  return { doc: role ? doc : null, role };
}
