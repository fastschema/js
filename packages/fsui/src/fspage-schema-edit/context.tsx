import { createContext, useContext } from "react";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { SchemaDefinition, schemaDefinitionSchema } from "fastschema";

export interface SchemaEditContextType {
  form: UseFormReturnOnChangeType<typeof schemaDefinitionSchema>;
  schemaDefinition: SchemaDefinition;
  getSchemas: () => SchemaDefinition[];
}

export const SchemaEditContext = createContext<SchemaEditContextType | null>(
  null,
);

export const useSchemaEditForm = () => {
  const context = useContext(SchemaEditContext);
  if (context === null) {
    throw new Error(
      "useSchemaEditForm must be used within a SchemaEditContext.Provider",
    );
  }

  return context.form;
};

export const useSchemasList = () => {
  const context = useContext(SchemaEditContext);
  if (context === null) {
    throw new Error(
      "useSchemasList must be used within a SchemaEditContext.Provider",
    );
  }

  return context.getSchemas();
};

/** The definition the server has. Without a name, the schema is a new one. */
export const useSavedDefinition = () => {
  const context = useContext(SchemaEditContext);
  if (context === null) {
    throw new Error(
      "useSavedDefinition must be used within a SchemaEditContext.Provider",
    );
  }

  return context.schemaDefinition;
};
