/**
 * Access rules, kept as pure functions so they can be unit-tested without a database.
 *
 * Model: every document has exactly one owner. The owner can grant access as EDITOR or VIEWER.
 * - owner:  read, edit, rename, delete, manage sharing
 * - editor: read, edit, rename — cannot delete or manage sharing
 * - viewer: read-only (and export) — cannot edit, rename, delete, or manage sharing
 * - null:   no access (API responds 404 so document existence isn't leaked)
 */
export type ShareRoleValue = "EDITOR" | "VIEWER";
export type AccessRole = "owner" | "editor" | "viewer" | null;

export type AccessCheckDoc = {
  ownerId: string;
  shares: { userId: string; role?: ShareRoleValue }[];
};

export function getAccessRole(doc: AccessCheckDoc, userId: string): AccessRole {
  if (doc.ownerId === userId) return "owner";
  const share = doc.shares.find((s) => s.userId === userId);
  if (!share) return null;
  return share.role === "VIEWER" ? "viewer" : "editor";
}

export type Action = "read" | "edit" | "delete" | "share";

export function can(role: AccessRole, action: Action): boolean {
  if (role === "owner") return true;
  if (role === "editor") return action === "read" || action === "edit";
  if (role === "viewer") return action === "read";
  return false;
}

/** Validate a share request before touching the DB. Returns an error message or null. */
export function validateShareTarget(params: {
  ownerId: string;
  targetUserId: string | null;
  alreadySharedWith: string[];
}): string | null {
  const { ownerId, targetUserId, alreadySharedWith } = params;
  if (!targetUserId) return "No user with that email exists.";
  if (targetUserId === ownerId) return "You already own this document.";
  if (alreadySharedWith.includes(targetUserId)) return "This document is already shared with that user.";
  return null;
}
