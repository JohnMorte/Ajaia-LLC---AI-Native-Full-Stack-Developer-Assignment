import { describe, expect, it } from "vitest";
import {
  fileToHtml,
  ImportError,
  markdownToHtml,
  MAX_UPLOAD_BYTES,
  textToHtml,
  titleFromFilename,
  validateUpload,
} from "@/lib/import";

describe("file import", () => {
  it("extracts clean document titles from filenames", () => {
    expect(titleFromFilename("Quarterly Plan.md")).toBe("Quarterly Plan");
    expect(titleFromFilename("notes.v2.txt")).toBe("notes.v2");
    expect(titleFromFilename(".md")).toBe("Imported document");
  });

  it("rejects unsupported extensions, empty files, and oversized files", () => {
    expect(() => validateUpload("photo.png", 100)).toThrow(ImportError);
    expect(() => validateUpload("empty.txt", 0)).toThrow(ImportError);
    expect(() => validateUpload("huge.txt", MAX_UPLOAD_BYTES + 1)).toThrow(ImportError);
    expect(() => validateUpload("valid.docx", 1024)).not.toThrow();
  });

  it("converts plain text into escaped paragraphs", () => {
    const html = textToHtml("Hello <script>alert(1)</script>\nLine 2\n\nSecond paragraph");
    expect(html).toBe(
      "<p>Hello &lt;script&gt;alert(1)&lt;/script&gt;<br>Line 2</p><p>Second paragraph</p>",
    );
  });

  it("converts markdown to HTML and escapes raw HTML blocks", () => {
    const html = markdownToHtml("# Heading\n\n- **Bold** item\n\n<script>bad()</script>");
    expect(html).toContain("<h1>Heading</h1>");
    expect(html).toContain("<strong>Bold</strong>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("converts uploaded .txt and .md buffers end-to-end", async () => {
    const html = await fileToHtml("spec.md", Buffer.from("## Spec\n\nBody text", "utf8"));
    expect(html).toContain("<h2>Spec</h2>");
    expect(html).toContain("<p>Body text</p>");
  });
});
