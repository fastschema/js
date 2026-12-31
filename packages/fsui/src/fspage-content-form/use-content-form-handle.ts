import { useEffect } from "react";
import { create } from "zustand";

/** Ties the header submit button to the form element it lives outside of. */
export const CONTENT_FORM_ID = "content-form";

export type ContentFormHandle = {
  isDirty: boolean;
  isSubmitting: boolean;
  canSubmit: boolean;
  reset: () => void;
  /** The version that the form is based on. */
  getVersion?: () => number | undefined;
  /** Runs a request after the other ones of the form, which can change the version. */
  inOrder?: <T>(request: () => Promise<T>) => Promise<T>;
};

type ContentFormHandleState = {
  handle: ContentFormHandle | null;
  setHandle: (handle: ContentFormHandle | null) => void;
};

/**
 * The form's action cluster renders in the page header, outside the React tree
 * of the form itself, so the form publishes its state here instead of passing
 * props down a branch that does not exist.
 */
export const useContentFormHandleStore = create<ContentFormHandleState>(
  (set) => ({
    handle: null,
    setHandle: (handle) => set({ handle }),
  }),
);

export const useContentFormHandle = () =>
  useContentFormHandleStore((state) => state.handle);

export const useSyncContentFormHandle = (handle: ContentFormHandle) => {
  const { isDirty, isSubmitting, canSubmit, reset, getVersion, inOrder } =
    handle;
  const setHandle = useContentFormHandleStore((state) => state.setHandle);

  useEffect(() => {
    setHandle({
      isDirty,
      isSubmitting,
      canSubmit,
      reset,
      getVersion,
      inOrder,
    });
    return () => setHandle(null);
  }, [isDirty, isSubmitting, canSubmit, reset, getVersion, inOrder, setHandle]);
};
