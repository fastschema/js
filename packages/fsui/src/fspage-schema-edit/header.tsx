import { SchemaEditHeaderBar } from "./header-bar";

import type { SchemaDefinition } from "fastschema";

/**
 * Schema editor header: a compact, always-visible bar with inline name/
 * namespace editing, label/primary-key selectors, a timestamps toggle and the
 * Save action. Replaces the former read-only summary + Settings modal.
 */
export const SchemaEditHeader = ({
  schemaDefinition: _schemaDefinition,
}: {
  schemaDefinition: SchemaDefinition;
}) => {
  return <SchemaEditHeaderBar />;
};
