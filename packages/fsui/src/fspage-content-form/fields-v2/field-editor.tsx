import { useFastSchema } from "fastschema/react";

import { Editor } from "@/components/fsui/fseditor";

import { controlProps, labelId } from "./control-props";
import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";

export type FieldEditorProps = BaseFieldProps;

/**
 * FieldEditor - Rich text editor field
 */
export const FieldEditor = ({ fieldDef, fieldApi }: FieldEditorProps) => {
  const { fastschema } = useFastSchema();
  const value = (fieldApi.state.value as string) ?? "";

  // Persist inline images through the real file API instead of the editor's
  // placeholder, so pasted/dropped images survive a page reload.
  const uploader = async (file: File): Promise<string> => {
    const result = await fastschema.file().upload([file]);
    const url = result.success[0]?.url;
    if (!url) {
      throw new Error("File upload failed");
    }
    return url;
  };

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      <Editor
        value={value}
        onChange={(content: string) => fieldApi.handleChange(content)}
        uploader={uploader}
        contentProps={{
          ...controlProps({ fieldDef, fieldApi }),
          "aria-labelledby": labelId(fieldDef.name),
        }}
      />
    </FieldWrapper>
  );
};
