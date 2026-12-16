import { createLowlight } from "lowlight";
import c from "highlight.js/lib/languages/c";

type HighlightNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HighlightNode[];
};

const lowlight = createLowlight({ c });

function textContent(node: HighlightNode): string {
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(textContent).join("");
}

function highlightCode(node: HighlightNode): void {
  if (node.type !== "element" || node.tagName !== "pre") return;

  const code = (node.children ?? []).find(
    (child) => child.type === "element" && child.tagName === "code",
  );
  if (!code) return;

  const classes = Array.isArray(code.properties?.className)
    ? (code.properties.className as string[])
    : [];
  if (!classes.includes("language-c")) return;

  const highlighted = lowlight.highlight("c", textContent(code));
  code.properties = { ...code.properties, className: [...classes, "hljs"] };
  code.children = highlighted.children as unknown as HighlightNode[];
}

/** A tiny, C-only rehype highlighter to avoid shipping 37 language grammars. */
export function rehypeCHighlight() {
  return function transform(tree: HighlightNode): void {
    const visit = (node: HighlightNode): void => {
      highlightCode(node);
      for (const child of node.children ?? []) visit(child);
    };
    visit(tree);
  };
}
