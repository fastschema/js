import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { ContentDeleteAction } from "./content-delete-action";
import { initializeFieldRenderers } from "./fields-v2/init";
import { ContentForm } from "./form";

import type { SchemaDefinition, UpdateOptions } from "fastschema";

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("fastschema/react", async (importOriginal) => {
  const fastschema = {
    saveSchemaContent: mocks.save,
    file: () => ({}),
    schema: () => ({ update: mocks.update, delete: mocks.delete }),
    getBackRefField: () => ({ name: "post" }),
  };
  const files = { items: [{ id: "f1", name: "one.txt", type: "text/plain" }] };
  return {
    ...(await importOriginal<object>()),
    useFastSchema: () => ({ fastschema }),
    useContentList: () => ({ result: files, reFetch: vi.fn() }),
  };
});
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: mocks.toastError },
}));

const schemaDef = {
  name: "post",
  namespace: "posts",
  fields: [
    { type: "uuid", name: "id", label: "ID", optional: true },
    { type: "string", name: "title", label: "Title", optional: true },
    {
      type: "file",
      name: "files",
      label: "Files",
      optional: true,
      multiple: true,
    },
  ],
} as unknown as SchemaDefinition;

const onDeleted = vi.fn();
const renderPage = (baseVersion?: number) =>
  render(
    <>
      <ContentForm
        schemaDefinition={schemaDef}
        initialData={{ id: "p1", title: "One" }}
        baseVersion={baseVersion}
      />
      <ContentDeleteAction
        schemaName="post"
        id="p1"
        label="Post"
        onDeleted={onDeleted}
      />
    </>,
  );
/** The request of a field, which saves at once. */
const removeFile = async (answer?: number) => {
  mocks.update.mockImplementationOnce(
    async (_: unknown, data: object, options?: UpdateOptions) => {
      options?.onVersion?.(answer);
      return data;
    },
  );
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Remove one.txt" })),
  );
};
const save = async () => {
  fireEvent.change(document.querySelector("#title") as HTMLInputElement, {
    target: { value: "Mine" },
  });
  await act(async () => {
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
  });
  return mocks.save.mock.calls[0][2] as UpdateOptions | undefined;
};
const remove = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  const dialog = await screen.findByRole("alertdialog");
  await act(async () =>
    fireEvent.click(
      [...dialog.querySelectorAll("button")].find(
        (b) => b.textContent === "Delete",
      ) as HTMLElement,
    ),
  );
};

beforeAll(() => {
  initializeFieldRenderers();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  vi.clearAllMocks();
  mocks.save.mockImplementation(async (_: unknown, data: object) => data);
});

describe("the version of an open record", () => {
  test("goes on with the requests of its own fields", async () => {
    renderPage(3);
    await removeFile(4);
    await removeFile(5);
    expect((await save())?.baseVersion).toBe(5);
  });

  test("stays if someone else has saved in between", async () => {
    renderPage(3);
    await removeFile(5);
    expect((await save())?.baseVersion).toBe(3);
  });

  test("stays unknown without versions", async () => {
    renderPage();
    await removeFile();
    expect(await save()).toBeUndefined();
  });
});

describe("deleting an open record", () => {
  test("is based on the version that the page shows", async () => {
    renderPage(3);
    await removeFile(4);
    await remove();
    expect(mocks.delete).toHaveBeenCalledWith("p1", { baseVersion: 4 });
    await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce());
  });

  test("tells that someone else has changed it", async () => {
    mocks.delete.mockRejectedValueOnce(
      new FsRequestError("changed", 409, undefined, {
        code: "version_conflict",
        data: { version: 5 },
      }),
    );
    renderPage(3);
    await remove();
    expect(mocks.toastError.mock.calls[0][0]).toContain(
      "Someone else has changed",
    );
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
