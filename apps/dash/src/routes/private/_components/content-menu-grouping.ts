import { slugToTitle } from "@/components/fsui/fscommon";

import type { MenuItemData } from "@/components/fsui/fslayout";
import type { SchemaDefinition } from "fastschema";

// Core schemas rendered in their own dedicated sections (Users, Files,
// Roles & Permissions), so they are kept out of the generic Content menu.
// Note: this is intentionally name-based, NOT is_system_schema — when
// FastSchema is used as a framework, user-registered Go structs are also
// system schemas and MUST stay visible under Content.
const contentMenuExcludedSchemaNames = ["user", "role", "permission", "file"];

// Minimum number of schemas sharing a name prefix before they are wrapped
// in a collapsible group. Below this, entries render flat under "Content"
// so single-schema prefixes don't add an extra layer to click through.
const MIN_GROUP_SIZE = 2;

// Schemas shown under the Content menu: exclude auto-generated junction
// tables and the core schemas that have their own dedicated sections.
export const filterContentSchemas = (
  schemas: SchemaDefinition[],
): SchemaDefinition[] =>
  schemas.filter(
    (schema) =>
      !schema.is_junction_schema &&
      !contentMenuExcludedSchemaNames.includes(schema.name),
  );

interface ContentMenuEntry {
  title: string;
  url: string;
  groupKey: string;
}

const toContentMenuEntry = (schema: SchemaDefinition): ContentMenuEntry => {
  const title = slugToTitle(schema.name);
  // Auto-group by the first word of the humanized title, e.g. "Order
  // Address" -> "Order". Single-word schemas key under their own word.
  const groupKey = title.split(" ")[0] ?? title;
  return { title, url: `/content/${schema.name}`, groupKey };
};

/**
 * Build the Content sidebar items from the schema list, grouping schemas
 * that share a leading word into collapsible sections. All non-junction,
 * non-core schemas stay visible — grouping only organizes, never hides.
 */
export const buildContentMenuItems = (
  schemas: SchemaDefinition[],
): MenuItemData[] => {
  const entries = filterContentSchemas(schemas).map(toContentMenuEntry);

  // Bucket entries by group key (insertion order of keys is irrelevant —
  // the top-level list is sorted alphabetically below).
  const buckets = new Map<string, ContentMenuEntry[]>();
  for (const entry of entries) {
    const bucket = buckets.get(entry.groupKey);
    if (bucket) {
      bucket.push(entry);
    } else {
      buckets.set(entry.groupKey, [entry]);
    }
  }

  const items: MenuItemData[] = [];
  const sortByTitle = (a: { title: string }, b: { title: string }) =>
    a.title.localeCompare(b.title);

  for (const key of [...buckets.keys()].sort((a, b) => a.localeCompare(b))) {
    const leaves = (buckets.get(key) ?? [])
      .map((entry) => ({ title: entry.title, url: entry.url }))
      .sort(sortByTitle);

    if (leaves.length >= MIN_GROUP_SIZE) {
      // Group node: no `url` -> NestedMenuItem renders it as a collapsible toggle.
      items.push({ title: key, items: leaves });
    } else {
      items.push(...leaves);
    }
  }

  return items;
};
