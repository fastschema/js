export const schemaError = (schemaName: string, error?: Error) => {
  return error || new Error(`Schema not found: ${schemaName ?? "unknown"}`);
};

const HTML_TAG = /<\/?[a-z][^>]*>/gi;
/** More than any cell can show. Keeps long articles cheap in a long list. */
const MAX_CELL_TEXT = 500;

/**
 * Text for one line of a table cell. The tags of rich text are left out. Only
 * long text can be rich, so all other values stay as they are.
 */
export const toPlainText = (value: unknown, fieldType?: string): unknown => {
  if (fieldType !== "text" || typeof value !== "string") return value;
  if (value.search(HTML_TAG) === -1) return value;
  // A space, so that two paragraphs do not become one word.
  const html = value.replaceAll(HTML_TAG, " ").slice(0, MAX_CELL_TEXT);
  // The parser is only needed for entities, such as &amp;. It runs no scripts
  // and loads nothing.
  const { body } = new DOMParser().parseFromString(html, "text/html");
  return (body.textContent ?? "").replaceAll(/\s+/g, " ").trim();
};
