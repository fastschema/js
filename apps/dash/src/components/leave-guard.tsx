import { useBlocker } from "@tanstack/react-router";

import { ConfirmDialog } from "@/components/fsui/fscommon";
import { useAppLayoutState } from "@/components/fsui/fslayout";

// Read from the store, not from a render: a form that is saved clears the flag
// and opens the next page before React renders again.
const hasUnsavedChanges = () =>
  !!useAppLayoutState.getState().pageInfo.hasUnsavedChanges;

/** Asks before a page with unsaved changes is left. */
export const LeaveGuard = () => {
  const { status, proceed, reset } = useBlocker({
    shouldBlockFn: hasUnsavedChanges,
    // Closing the tab or loading another address can only be stopped by the
    // dialog of the browser.
    enableBeforeUnload: hasUnsavedChanges,
    withResolver: true,
  });

  return (
    <ConfirmDialog
      open={status === "blocked"}
      onOpenChange={(open) => {
        if (!open) reset?.();
      }}
      title="Discard your changes?"
      description="This page has changes that are not saved. They are lost when you leave it."
      confirmLabel="Discard changes"
      cancelLabel="Keep editing"
      onConfirm={() => proceed?.()}
    />
  );
};
