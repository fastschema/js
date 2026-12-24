import { useFastSchema } from "fastschema/react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

import { DiagramPanel } from "./_components/diagram";

export interface SchemasDiagramPageProps {
  /** The address of the editor of a schema. */
  createEditLink: (schemaName: string) => string;
}

/**
 * Shows the schemas and their relations. It is read-only: the schema editor
 * checks a schema, keeps the data of renamed fields and warns about unsaved
 * changes, so changes are made there.
 */
export const SchemasDiagramPage = ({
  createEditLink,
}: SchemasDiagramPageProps) => {
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const allSchemas = appConfig?.schemas;
  const [showSystem, setShowSystem] = useState(true);

  // Junction schemas are generated for n:n relations, which have their line.
  const schemas = useMemo(
    () =>
      (allSchemas ?? []).filter(
        (schema) =>
          !schema.is_junction_schema &&
          (showSystem || !schema.is_system_schema),
      ),
    [allSchemas, showSystem],
  );
  const hasOwnSchemas = !!allSchemas?.some(
    (schema) => !schema.is_junction_schema && !schema.is_system_schema,
  );

  return (
    <DiagramPanel
      schemas={schemas}
      createEditLink={createEditLink}
      actions={
        hasOwnSchemas && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowSystem(!showSystem)}
          >
            {showSystem ? "Hide system schemas" : "Show system schemas"}
          </Button>
        )
      }
    />
  );
};
