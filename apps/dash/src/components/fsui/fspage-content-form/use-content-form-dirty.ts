import { useEffect } from "react";

import { patchPageInfo } from "@/components/fsui/fslayout/store";

/**
 * Mirrors the form's dirty state into the layout store. Without this the router
 * `Block` guard never fires for content forms and an in-progress edit is lost
 * silently on navigation or tab close.
 */
export const useContentFormDirty = ({
  isDirty,
  isSubmitting,
  isEditing,
}: {
  isDirty: boolean;
  isSubmitting: boolean;
  isEditing: boolean;
}) => {
  useEffect(() => {
    // An untouched create form has nothing to report: "Saved" would claim a
    // record exists. An untouched edit form genuinely is saved.
    const idleState = isEditing ? "saved" : undefined;
    patchPageInfo({
      hasUnsavedChanges: isDirty,
      saveState: isSubmitting ? "saving" : isDirty ? "dirty" : idleState,
    });
  }, [isDirty, isSubmitting, isEditing]);

  useEffect(() => {
    // Leaving the page must not strand a block on the next route.
    return () =>
      patchPageInfo({ hasUnsavedChanges: false, saveState: undefined });
  }, []);
};

/**
 * Clears the navigation guard after a successful save.
 *
 * A form that navigates away on success (create user, create role) submits, then
 * routes. The form's own state settles after that, so without this the router
 * `Block` still sees unsaved changes and refuses the redirect.
 */
export const markFormSaved = () => {
  patchPageInfo({ hasUnsavedChanges: false, saveState: "saved" });
};
