import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { DeleteSchema } from "./delete-schema";

import type { SchemaDefinition } from "fastschema";

const mocks = vi.hoisted(() => ({
  remove: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));

const schema = (name: string, relations: Record<string, string> = {}) =>
  ({
    name,
    namespace: `${name}s`,
    fields: Object.entries(relations).map(([field, target]) => ({
      type: "relation",
      name: field,
      relation: { schema: target },
    })),
  }) as unknown as SchemaDefinition;

vi.mock("fastschema/react", () => ({
  useFastSchema: () => ({
    fastschema: {
      schemas: () => ({ delete: mocks.remove }),
      state: () => ({
        appConfig: {
          schemas: [
            schema("tag", { parent: "tag" }),
            schema("post", { tags: "tag", category: "category" }),
          ],
        },
      }),
    },
  }),
}));
vi.mock("sonner", () => ({ toast: mocks.toast }));

const open = (onDeleted = vi.fn()) => {
  render(
    <DeleteSchema
      schema={schema("tag")}
      onDeleted={onDeleted}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Delete schema tag" }));
  return onDeleted;
};
const confirmButton = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: "Delete schema" });
const typeName = (value: string) =>
  fireEvent.change(screen.getByLabelText(/to confirm/), { target: { value } });

describe("DeleteSchema", () => {
  beforeEach(() => {
    mocks.remove.mockReset().mockResolvedValue(undefined);
  });

  test("deletes only after the name of the schema was typed", async () => {
    expect.hasAssertions();
    const onDeleted = open();
    expect(confirmButton().disabled).toBe(true);
    typeName("ta");
    fireEvent.submit(confirmButton().form as HTMLFormElement);
    expect(mocks.remove).not.toHaveBeenCalled();

    typeName("tag");
    fireEvent.click(confirmButton());
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(mocks.remove).toHaveBeenCalledWith("tag");
  });

  test("names the relation fields that are removed from other schemas", () => {
    open();
    const text = screen.getByRole("alertdialog").textContent;
    expect(text).toContain("post.tags");
    expect(text).not.toContain("tag.parent");
    expect(text).not.toContain("post.category");
  });

  test("stays open and shows the reason when the server refuses", async () => {
    expect.hasAssertions();
    mocks.remove.mockRejectedValueOnce(new Error("in use"));
    const onDeleted = open();
    typeName("tag");
    fireEvent.click(confirmButton());
    await waitFor(() =>
      expect(mocks.toast.error).toHaveBeenCalledWith(
        "Failed to delete schema: in use",
      ),
    );
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
