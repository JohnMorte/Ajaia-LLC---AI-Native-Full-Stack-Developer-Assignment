/**
 * Pure Tiptap/ProseMirror JSON -> Markdown converter for one-click .md export.
 */
type Mark = { type: string };
type Node = {
  type?: string;
  text?: string;
  marks?: Mark[];
  attrs?: { level?: number };
  content?: Node[];
};

function renderInline(nodes?: Node[]): string {
  if (!nodes) return "";
  return nodes
    .map((n) => {
      if (n.type === "hardBreak") return "  \n";
      let text = n.text ?? "";
      if (n.marks) {
        for (const m of n.marks) {
          if (m.type === "code") text = `\`${text}\``;
          else if (m.type === "bold") text = `**${text}**`;
          else if (m.type === "italic") text = `*${text}*`;
          else if (m.type === "underline") text = `<u>${text}</u>`;
        }
      }
      return text;
    })
    .join("");
}

function renderBlocks(nodes?: Node[], indent = ""): string {
  if (!nodes) return "";
  const parts: string[] = [];

  for (const n of nodes) {
    switch (n.type) {
      case "heading": {
        const level = Math.min(Math.max(n.attrs?.level ?? 1, 1), 6);
        parts.push(`${"#".repeat(level)} ${renderInline(n.content)}`);
        break;
      }
      case "paragraph": {
        parts.push(renderInline(n.content));
        break;
      }
      case "bulletList": {
        const items = (n.content ?? []).map((li) => {
          const text = renderBlocks(li.content, indent + "  ").replace(/\n\n/g, `\n${indent}  `);
          return `${indent}- ${text}`;
        });
        parts.push(items.join("\n"));
        break;
      }
      case "orderedList": {
        const items = (n.content ?? []).map((li, i) => {
          const text = renderBlocks(li.content, indent + "   ").replace(/\n\n/g, `\n${indent}   `);
          return `${indent}${i + 1}. ${text}`;
        });
        parts.push(items.join("\n"));
        break;
      }
      case "blockquote": {
        const inner = renderBlocks(n.content)
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n");
        parts.push(inner);
        break;
      }
      case "horizontalRule": {
        parts.push("---");
        break;
      }
      default: {
        if (n.content) parts.push(renderBlocks(n.content, indent));
      }
    }
  }

  return parts.join("\n\n").trim();
}

export function tiptapJsonToMarkdown(doc: unknown, fallbackTitle?: string): string {
  const root = doc as Node | null | undefined;
  const body = root && root.type === "doc" ? renderBlocks(root.content) : "";
  if (!body && fallbackTitle) return `# ${fallbackTitle}\n`;
  return body + "\n";
}

export function safeFilename(title: string, ext = "md"): string {
  const slug = title
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return `${slug || "document"}.${ext}`;
}
