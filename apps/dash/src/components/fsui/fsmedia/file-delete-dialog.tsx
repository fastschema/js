import { DeleteConfirmDialog } from "@/components/fsui/fscommon";

import type { FsFile } from "fastschema";

const MAX_LISTED_NAMES = 5;

export interface FileDeleteDialogProps {
  files: FsFile[];
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Asks before the files are deleted. It is open while there are files. */
export function FileDeleteDialog({
  files,
  isDeleting,
  onCancel,
  onConfirm,
}: FileDeleteDialogProps) {
  const names = files.slice(0, MAX_LISTED_NAMES).map(({ name }) => name);
  const rest = files.length - names.length;
  if (rest > 0) names.push(`${rest} more`);

  return (
    <DeleteConfirmDialog
      open={files.length > 0}
      onOpenChange={(open) => {
        if (!open && !isDeleting) onCancel();
      }}
      title={
        files.length > 1 ? `Delete ${files.length} files?` : "Delete this file?"
      }
      description={`${names.join(", ")} will be deleted. Content that uses ${files.length > 1 ? "these files" : "this file"} will no longer show ${files.length > 1 ? "them" : "it"}.`}
      isPending={isDeleting}
      onConfirm={onConfirm}
    />
  );
}
