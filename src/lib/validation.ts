import { z } from "zod";

export const MAX_TITLE_LENGTH = 200;
/** Rough guard against abusive payloads; ~1MB of serialized JSON. */
export const MAX_CONTENT_BYTES = 1_000_000;

const titleSchema = z
  .string()
  .trim()
  .min(1, "Title cannot be empty")
  .max(MAX_TITLE_LENGTH, `Title must be at most ${MAX_TITLE_LENGTH} characters`);

/** Tiptap JSON doc, or an HTML string (used for freshly imported docs until first save). */
const contentSchema = z
  .union([
    z.object({ type: z.literal("doc") }).passthrough(),
    z.string(),
  ])
  .refine((c) => JSON.stringify(c).length <= MAX_CONTENT_BYTES, "Document is too large");

export const createDocumentSchema = z.object({
  title: titleSchema.optional(),
  content: contentSchema.optional(),
});

export const updateDocumentSchema = z
  .object({
    title: titleSchema.optional(),
    content: contentSchema.optional(),
  })
  .refine((v) => v.title !== undefined || v.content !== undefined, "Nothing to update");

export const shareRoleSchema = z.enum(["EDITOR", "VIEWER"]);

export const shareSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  role: shareRoleSchema.default("EDITOR"),
});

export const updateShareRoleSchema = z.object({
  userId: z.string().min(1),
  role: shareRoleSchema,
});

export const createCommentSchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty").max(2000, "Comment is too long"),
});

export const updateCommentSchema = z.object({
  commentId: z.string().min(1),
  resolved: z.boolean(),
});

export const restoreVersionSchema = z.object({
  versionId: z.string().min(1),
});

export const loginSchema = z.object({ userId: z.string().min(1) });

export const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] } as const;

/** Turn a zod error into a single readable message for the UI. */
export function firstIssue(err: z.ZodError): string {
  return err.issues[0]?.message ?? "Invalid request";
}
