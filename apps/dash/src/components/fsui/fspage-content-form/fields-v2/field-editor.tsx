import { isPrivateFile } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { lazy, Suspense } from "react";
import { toast } from "sonner";

import { PRIVATE_IN_TEXT } from "@/components/fsui/fsmedia/file-utils";
import {
  canUploadPublic,
  usePrivateDisks,
} from "@/components/fsui/fsmedia/hooks/use-private-disks";
import { Skeleton } from "@/components/ui/skeleton";

import { controlProps, labelId } from "./control-props";
import { FieldWrapper } from "./field-wrapper";
import { textValue } from "./text-value";

import type { BaseFieldProps } from "../types";

// The editor is larger than all other fields together, so only a form that has
// a rich text field loads it.
const Editor = lazy(() =>
  import("@/components/fsui/fseditor").then((module) => ({
    default: module.Editor,
  })),
);

export type FieldEditorProps = BaseFieldProps;

/**
 * FieldEditor - Rich text editor field
 */
export const FieldEditor = ({ fieldDef, fieldApi }: FieldEditorProps) => {
  const { fastschema } = useFastSchema();
  const value = (fieldApi.state.value as string) ?? "";
  const disks = usePrivateDisks();

  // Persist inline images through the real file API instead of the editor's
  // placeholder, so pasted/dropped images survive a page reload.
  const uploader = async (file: File): Promise<string> => {
    // The editor does not show the reason of an error.
    const refuse = () => {
      toast.error(PRIVATE_IN_TEXT);
      return new Error(PRIVATE_IN_TEXT);
    };
    if (!canUploadPublic(disks)) throw refuse();
    const result = await fastschema.file().upload([file]);
    const uploaded = result.success[0];
    if (!uploaded?.url) {
      throw new Error("File upload failed");
    }
    if (isPrivateFile(uploaded)) throw refuse();
    return uploaded.url;
  };

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      {/* The height of an empty editor, so the fields below do not move. */}
      <Suspense fallback={<Skeleton className="h-[122px] w-full" />}>
        <Editor
          value={value}
          onChange={(content: string) =>
            fieldApi.handleChange(textValue(fieldDef, content))
          }
          uploader={uploader}
          contentProps={{
            ...controlProps({ fieldDef, fieldApi }),
            "aria-labelledby": labelId(fieldDef.name),
          }}
        />
      </Suspense>
    </FieldWrapper>
  );
};
