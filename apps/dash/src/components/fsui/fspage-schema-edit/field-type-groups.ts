import type { FieldType } from "fastschema";

type FieldTypeGroup = {
  label: string;
  types: FieldType[];
  /** Per-group display-label overrides (e.g. show `int` as "Number" in Common). */
  labels?: Partial<Record<FieldType, string>>;
};

/**
 * Field types arranged into the palette's labelled groups. The order here is the
 * order shown in the "Field Types" palette (two-column grid per group). Scalar
 * types append a field on click; `relation`/`file` need target-schema
 * configuration and `enum` needs its values, so their click opens the field
 * editor dialog pre-set to that type instead of appending a blank field.
 */
export const fieldTypeGroups: FieldTypeGroup[] = [
  // Quick access to the most-used types; these intentionally repeat below.
  {
    label: "Common",
    types: ["string", "text", "int", "file", "relation", "enum", "time", "json"],
    labels: { int: "Number" },
  },
  { label: "Text", types: ["string", "text"] },
  { label: "Choice", types: ["bool", "enum"] },
  {
    label: "Number",
    types: [
      "int",
      "float32",
      "int8",
      "int16",
      "int32",
      "int64",
      "uint",
      "uint8",
      "uint16",
      "uint32",
      "uint64",
      "float64",
    ],
  },
  { label: "Advanced", types: ["relation", "file", "json", "uuid", "time", "bytes"] },
];

export const configuredFieldTypes: FieldType[] = [
  "relation",
  "file",
  "enum",
];
