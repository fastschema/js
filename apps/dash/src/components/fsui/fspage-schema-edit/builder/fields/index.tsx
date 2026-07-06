import { FieldTypesPalette } from "./field-types-palette";
import { FieldsList } from "./fields-list";

/**
 * Fields tab body: a fixed-width "Field Types" palette on the left and the
 * schema's "Fields" list on the right. Filter text comes from the tab bar.
 */
export const SchemaFieldsTab = ({ filter }: { filter?: string }) => (
  <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
    <FieldTypesPalette />
    <FieldsList filter={filter} />
  </div>
);
