import { useStore } from "@tanstack/react-form";
import { dequal } from "dequal";
import { useRef } from "react";

import { useContentFormDirty } from "./use-content-form-dirty";
import { useSyncContentFormHandle } from "./use-content-form-handle";

import type { UseFormReturnOnChangeType } from "../fsform/fsform";

/**
 * Publishes a TanStack form's state so the page header can drive it.
 *
 * The user and role forms are shaped differently from the schema-driven content
 * form, but they hand their Save button to the same header, so they share this
 * bridge rather than each growing their own store.
 */
export const usePublishFormActions = (
  form: UseFormReturnOnChangeType,
  isEditing: boolean,
) => {
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const canSubmit = useStore(form.store, (state) => state.canSubmit);
  const values = useStore(form.store, (state) => state.values);

  // Same reason as the content form: `state.isDirty` flips as soon as a field
  // normalizes its value while mounting, which is not the user changing anything.
  const loadedValues = useRef(values);
  const isDirty = !dequal(values, loadedValues.current);

  useSyncContentFormHandle({
    isDirty,
    isSubmitting,
    canSubmit,
    hasErrors: false,
    reset: () => form.reset(loadedValues.current as never),
  });
  useContentFormDirty({ isDirty, isSubmitting, isEditing });
};
