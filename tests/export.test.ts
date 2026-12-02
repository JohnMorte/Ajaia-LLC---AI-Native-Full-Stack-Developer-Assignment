import { describe, expect, it } from "vitest";
import { safeFilename, tiptapJsonToMarkdown } from "@/lib/export";

describe("markdown export", () => {
  it("converts headings, inline marks, and lists to clean Markdown", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Release Notes" }] },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Shipped " },
            { type: "text", marks: [{ type: "bold" }], text: "roles" },
            { type: "text", text: " and " },
            { type: "text", marks: [{ type: "italic" }], text: "exports" },
            { type: "text", text: " with " },
            { type: "text", marks: [{ type: "underline" }], text: "tests" },
            { type: "text", text: "." },
          ],
        },
        {
          type: "bulletList",
          content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Viewer mode" }] }] },
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Markdown download" }] }] },
          ],
        },
        {
          type: "orderedList",
          content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "First" }] }] },
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Second" }] }] },
          ],
        },
      ],
    };

    const md = tiptapJsonToMarkdown(doc);
    expect(md).toContain("# Release Notes");
    expect(md).toContain("Shipped **roles** and *exports* with <u>tests</u>.");
    expect(md).toContain("- Viewer mode\n- Markdown download");
    expect(md).toContain("1. First\n2. Second");
  });

  it("sanitizes exported filenames", () => {
    expect(safeFilename("Q4 Roadmap / Plan?", "md")).toBe("Q4-Roadmap-Plan.md");
    expect(safeFilename("   ", "md")).toBe("document.md");
  });
});
