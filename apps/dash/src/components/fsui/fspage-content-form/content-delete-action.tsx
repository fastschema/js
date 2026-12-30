import { Trash2Icon } from "lucide-react";
import { Fragment, useState } from "react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { DeleteConfirmDialog } from "@/components/fsui/fscommon";
import { patchPageInfo } from "@/components/fsui/fslayout/store";
import { useContentDelete } from "@/components/fsui/fspage-content-list/use-content-delete";

import { useContentFormHandleStore } from "./use-content-form-handle";

import type { PKType } from "fastschema";

export interface ContentDeleteActionProps {
  schemaName: string;
  id: PKType;
  label: string;
  recordLabel?: string;
  onDeleted: () => void;
}

/**
 * Delete for the record open in the edit form. Separated from the primary
 * button by a rule so the destructive action is never the one hit by reflex.
 */
export const ContentDeleteAction = ({
  schemaName,
  id,
  label,
  recordLabel,
  onDeleted,
}: ContentDeleteActionProps) => {
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const { deleteRecord } = useContentDelete({ schemaName });

  return (
    <Fragment>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="text-destructive hover:text-destructive hover:bg-destructive/10"
        onClick={() => setOpen(true)}
      >
        <Trash2Icon className="size-3.5" />
        <span className="sr-only @2xl/page-header:not-sr-only">Delete</span>
      </Button>
      <Separator
        orientation="vertical"
        className="data-[orientation=vertical]:h-5"
      />
      <DeleteConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Delete ${label}?`}
        description={`"${recordLabel ?? id}" will be removed.`}
        isPending={isPending}
        onConfirm={async () => {
          const { handle } = useContentFormHandleStore.getState();
          const request = () =>
            deleteRecord(id, recordLabel ?? String(id), {
              baseVersion: handle?.getVersion?.(),
            });
          setIsPending(true);
          const deleted = await (handle?.inOrder?.(request) ?? request());
          setIsPending(false);
          if (deleted) {
            setOpen(false);
            // The record is gone, so a half-typed edit is no longer worth
            // blocking navigation over.
            patchPageInfo({ hasUnsavedChanges: false });
            onDeleted();
          }
        }}
      />
    </Fragment>
  );
};
