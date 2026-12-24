import { LoaderIcon, RotateCcwIcon, SaveIcon } from "lucide-react";
import { Fragment } from "react";

import { Button } from "@/components/ui/button";
import { PopConfirm } from "@/components/fsui/fscommon/pop-confirm";

import {
  CONTENT_FORM_ID,
  useContentFormHandle,
} from "./use-content-form-handle";

import type { ReactNode } from "react";

export interface ContentFormActionsProps {
  isEditing?: boolean;
  /** Destructive actions belong here, kept away from the primary button. */
  extraActions?: ReactNode;
}

/**
 * Rendered by the page header, so it drives the form through the published
 * handle and the native `form` attribute rather than through props.
 */
export const ContentFormActions = ({
  isEditing,
  extraActions,
}: ContentFormActionsProps) => {
  const handle = useContentFormHandle();
  const isDirty = handle?.isDirty ?? false;
  const isSubmitting = handle?.isSubmitting ?? false;
  const canSubmit = handle?.canSubmit ?? false;

  return (
    <Fragment>
      {extraActions}
      <PopConfirm
        title="Discard your changes?"
        description="Every field returns to its last saved value."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={() => handle?.reset()}
      >
        <Button
          type="button"
          size="sm"
          variant="outline"
          title="Discard"
          disabled={!isDirty || isSubmitting}
        >
          <RotateCcwIcon className="size-3.5" />
          <span className="sr-only @2xl/page-header:not-sr-only">Discard</span>
        </Button>
      </PopConfirm>
      <Button
        type="submit"
        size="sm"
        form={CONTENT_FORM_ID}
        // On create a record built entirely from defaults is still a valid
        // record, so only editing requires a change before saving.
        // It works with errors too: the form then points out the first one.
        disabled={!canSubmit || isSubmitting || (isEditing && !isDirty)}
      >
        {isSubmitting ? (
          <Fragment>
            <LoaderIcon className="animate-spin" />
            <span>Saving...</span>
          </Fragment>
        ) : (
          <Fragment>
            <SaveIcon className="size-3.5" />
            <span>{isEditing ? "Update" : "Create"}</span>
          </Fragment>
        )}
      </Button>
    </Fragment>
  );
};
