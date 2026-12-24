import type { JSONContent } from "@tiptap/react";

const HTML_TAG = /<\/?[a-z][^>]*>|<!--/i;

/** One paragraph; its single line breaks become hard breaks. */
const paragraph = (text: string): JSONContent => ({
  type: "paragraph",
  content: text.split("\n").flatMap((line, index) => [
    ...(index > 0 ? [{ type: "hardBreak" }] : []),
    // ProseMirror does not allow empty text nodes.
    ...(line ? [{ type: "text", text: line }] : []),
  ]),
});

/**
 * The editor reads its value as HTML, where a line break is only a space. Text
 * without any tag is plain text, so its lines are kept as paragraphs and breaks.
 */
export const toEditorContent = (value: string): string | JSONContent => {
  if (!value || HTML_TAG.test(value)) return value;
  return {
    type: "doc",
    content: value.replace(/\r\n?/g, "\n").split("\n\n").map(paragraph),
  };
};
