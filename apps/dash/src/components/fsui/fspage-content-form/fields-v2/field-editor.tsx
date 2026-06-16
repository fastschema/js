import { Editor } from "@/components/fsui/fseditor";

import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";

export type FieldEditorProps = BaseFieldProps;

/**
 * FieldEditor - Rich text editor field
 */
export const FieldEditor = ({ fieldDef, fieldApi }: FieldEditorProps) => {
  const value = (fieldApi.state.value as string) ?? "";

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      <Editor
        value={value}
        onChange={(content: string) => fieldApi.handleChange(content)}
      />
    </FieldWrapper>
  );
};
