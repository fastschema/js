import type { SchemaDefinition, WebhookEvent } from "fastschema";

export const ALL_SCHEMAS = "*";

export const WEBHOOK_EVENTS: { value: WebhookEvent; label: string }[] = [
  { value: "content.create", label: "Create" },
  { value: "content.update", label: "Update" },
  { value: "content.delete", label: "Delete" },
];

const WITHOUT_EVENTS = new Set(["session", "role", "permission", "migration"]);

/** The schemas that a webhook can have, by the same rule as on the server. */
export const schemasWithEvents = (schemas: SchemaDefinition[]): string[] =>
  schemas
    .filter(
      ({ name, is_junction_schema }) =>
        !is_junction_schema &&
        !name.startsWith("_") &&
        !WITHOUT_EVENTS.has(name),
    )
    .map(({ name }) => name)
    .sort();

export const isHttpUrl = (text: string): boolean => {
  try {
    return ["http:", "https:"].includes(new URL(text).protocol);
  } catch {
    return false;
  }
};

export const isUnencrypted = (url: string): boolean =>
  /^\s*http:\/\//i.test(url);

const TOKENS = /"(?:\\.|[^"\\])*"|[{}[\],:]|[^\s{}[\],:"]+/g;

/**
 * Indents JSON as text. JSON.parse would round large numbers, and the page has
 * to show what was sent.
 */
export const indentJson = (text: string): string => {
  let depth = 0;
  let previous = "";
  let result = "";
  const newLine = () => `\n${"  ".repeat(depth)}`;
  for (const [token] of text.matchAll(TOKENS)) {
    const isOpened = previous === "{" || previous === "[";
    if (token === "}" || token === "]") {
      depth--;
      result += isOpened ? token : newLine() + token;
    } else {
      if (isOpened || previous === ",") result += newLine();
      result += token === ":" ? ": " : token;
      if (token === "{" || token === "[") depth++;
    }
    previous = token;
  }
  return result;
};
