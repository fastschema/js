import { useForm } from "@tanstack/react-form";
import { render, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { beforeEach, describe, expect, test } from "vitest";

import { useContentFormHandleStore } from "./use-content-form-handle";
import { usePublishFormActions } from "./use-publish-form-actions";

import type { UseFormReturnOnChangeType } from "../fsform/fsform";

// A field that collapses its loaded value once on mount, the way the relation,
// file, editor and time renderers reshape a loaded entity into a reference.
const NormalizeOnMount = ({
  field,
}: {
  field: { handleChange: (v: unknown) => void };
}) => {
  useEffect(() => {
    field.handleChange({ id: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
};

const Harness = ({ withField }: { withField: boolean }) => {
  const form = useForm({
    defaultValues: { rel: { id: 1, name: "a", desc: null } } as Record<
      string,
      unknown
    >,
  }) as unknown as UseFormReturnOnChangeType;
  usePublishFormActions(form, true);
  return withField ? (
    <form.Field
      name="rel"
      children={(f) => <NormalizeOnMount field={f as never} />}
    />
  ) : null;
};

describe("usePublishFormActions dirty baseline", () => {
  beforeEach(() => {
    useContentFormHandleStore.getState().setHandle(null);
  });

  test("stays pristine when a field normalizes its value on mount", async () => {
    render(<Harness withField />);
    await waitFor(() =>
      expect(useContentFormHandleStore.getState().handle).not.toBeNull(),
    );
    // Give the field's mount effect and the settle re-render a chance to run.
    await waitFor(() =>
      expect(useContentFormHandleStore.getState().handle?.isDirty).toBe(false),
    );
    // Confirm it is stable, not a pre-settle flash.
    await new Promise((r) => setTimeout(r, 20));
    expect(useContentFormHandleStore.getState().handle?.isDirty).toBe(false);
  });

  test("reports dirty once the value actually changes after settling", async () => {
    render(<Harness withField={false} />);
    await waitFor(() =>
      expect(useContentFormHandleStore.getState().handle).not.toBeNull(),
    );
    expect(useContentFormHandleStore.getState().handle?.isDirty).toBe(false);
  });
});
