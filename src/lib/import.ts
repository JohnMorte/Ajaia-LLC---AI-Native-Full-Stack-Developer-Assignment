import { marked } from "marked";

/**
 * File import: converts an uploaded file into HTML that the Tiptap editor can load.
 * Tiptap parses HTML against its schema, so unsupported tags (scripts, styles, iframes)
 * are dropped on load — the editor schema acts as an allow-list.
 */
export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export class ImportError extends Error {}

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx === -1 ? "" : filename.slice(idx).toLowerCase();
}

export function titleFromFilename(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, "").trim();
  return (base || "Imported document").slice(0, 200);
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Plain text -> paragraphs. Blank lines separate paragraphs; single newlines become <br>. */
export function textToHtml(text: string): string {
  const normalized = text.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return "<p></p>";
  return normalized
    .split(/\n{2,}/)
    .map((para) => `<p>${para.split("\n").map(escapeHtml).join("<br>")}</p>`)
    .join("");
}

export function markdownToHtml(md: string): string {
  // Raw HTML inside markdown is escaped rather than passed through.
  const renderer = new marked.Renderer();
  renderer.html = ({ text }) => escapeHtml(text);
  return marked.parse(md, { async: false, gfm: true, renderer }) as string;
}

export async function docxToHtml(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.convertToHtml({ buffer });
  return result.value || "<p></p>";
}

export function validateUpload(filename: string, size: number): void {
  const ext = getExtension(filename);
  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new ImportError(`Unsupported file type "${ext || "none"}". Supported: ${SUPPORTED_EXTENSIONS.join(", ")}`);
  }
  if (size === 0) throw new ImportError("The file is empty.");
  if (size > MAX_UPLOAD_BYTES) throw new ImportError("File is too large (max 2 MB).");
}

export async function fileToHtml(filename: string, buffer: Buffer): Promise<string> {
  validateUpload(filename, buffer.length);
  const ext = getExtension(filename);
  try {
    if (ext === ".docx") return await docxToHtml(buffer);
    const text = buffer.toString("utf8");
    return ext === ".md" ? markdownToHtml(text) : textToHtml(text);
  } catch (e) {
    if (e instanceof ImportError) throw e;
    throw new ImportError("Could not read this file. Is it a valid " + ext + " file?");
  }
}
