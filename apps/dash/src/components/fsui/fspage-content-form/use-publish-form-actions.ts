import { useStore } from "@tanstack/react-form";
import { dequal } from "dequal";
import { useEffect, useRef, useState } from "react";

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

  // `state.isDirty` flips as soon as a field reshapes its loaded value while
  // mounting, which is not the user changing anything. Comparing against a
  // snapshot avoids that, but the snapshot has to be the value the fields
  // settle on: field renderers normalize inside their own mount effects, which
  // React runs before this parent effect, so capturing the baseline here (once,
  // after they settle) keeps a freshly opened form pristine.
  const loadedValues = useRef(values);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    loadedValues.current = form.store.state.values;
    setSettled(true);
  }, [form]);
  // `settled` gates the very first render so a mount-time normalization that
  // lands before the effect cannot leak a spurious dirty into the header.
  const isDirty = settled && !dequal(values, loadedValues.current);

  useSyncContentFormHandle({
    isDirty,
    isSubmitting,
    canSubmit,
    hasErrors: false,
    reset: () => form.reset(loadedValues.current as never),
  });
  useContentFormDirty({ isDirty, isSubmitting, isEditing });
};
