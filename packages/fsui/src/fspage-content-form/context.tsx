import { createContext, useContext } from "react";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type {
  FieldDefinition,
  Entity,
  PKType,
  SchemaDefinition,
} from "fastschema";
import type * as z from "zod";

export interface ContentEditContextType<
  T extends z.ZodObject<Record<string, z.ZodType>> = z.ZodObject<
    Record<string, z.ZodType>
  >,
> {
  pkValue?: PKType;
  form: UseFormReturnOnChangeType<T>;
  schemaDef: SchemaDefinition;
  getField: (name: string) => FieldDefinition | undefined;
  /**
   * For the fields that save at once. It waits for the other requests of the form, and
   * asks the user if someone else has changed the record.
   */
  updateRecord?: (data: Entity) => Promise<unknown>;
}

export const ContentEditContext = createContext<ContentEditContextType | null>(
  null,
);

export const useContentEditContext = <
  T extends ContentEditContextType["form"],
>() => {
  const context = useContext(ContentEditContext);
  if (!context) {
    throw new Error(
      "useContentEditContext must be used within ContentEditContext.Provider",
    );
  }
  return {
    ...context,
    form: context.form as T,
    isEditing: Boolean(context.pkValue),
  };
};

export const useContentEditForm = <
  T extends ContentEditContextType["form"],
>() => {
  return useContentEditContext<T>().form;
};

export const useSchemaDefinition = () => {
  return useContentEditContext().schemaDef;
};

export const useFieldDefinition = (name: string) => {
  return useContentEditContext().getField(name);
};

export const useContentEditPKValue = () => {
  const context = useContentEditContext();
  return context.pkValue as PKType | undefined;
};
