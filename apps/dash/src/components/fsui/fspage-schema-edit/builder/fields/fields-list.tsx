import { useMemo } from "react";

import { Badge } from "@/components/ui/badge";

import { fieldTypesInfo } from "../../common";

import { SchemaFieldRow } from "./field-row";
import { useFieldsTab } from "./hooks";

import type { FieldDefinition } from "fastschema";

const matches = (field: FieldDefinition, q: string) =>
  (field.label || field.name).toLowerCase().includes(q) ||
  field.name.toLowerCase().includes(q) ||
  (fieldTypesInfo[field.type]?.label ?? field.type).toLowerCase().includes(q);

/** Right "Fields" column: the schema's field list, filterable by name/type. */
export const FieldsList = ({ filter = "" }: { filter?: string }) => {
  const { fields, removeField } = useFieldsTab();

  const q = filter.trim().toLowerCase();
  const visible = useMemo(
    () => (q ? fields.filter((f) => matches(f, q)) : fields),
    [fields, q],
  );

  return (
    <div className="bg-card flex flex-col rounded-lg border p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold">Fields</span>
        <Badge
          variant="secondary"
          className="text-muted-foreground font-normal"
        >
          {fields.length} {fields.length === 1 ? "field" : "fields"}
        </Badge>
      </div>
      <div className="flex flex-col gap-2">
        {visible.map((field) => (
          <SchemaFieldRow
            key={field.name}
            field={field}
            onRemove={() => removeField(field.name)}
          />
        ))}
      </div>
      {visible.length === 0 && (
        <div className="text-muted-foreground py-10 text-center text-sm">
          {fields.length === 0
            ? "No fields yet. Choose a type under Field Types to add one."
            : "No fields match your filter."}
        </div>
      )}
    </div>
  );
};
