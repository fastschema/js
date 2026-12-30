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
    schema: () => ({
      update: mocks.update,
      delete: mocks.delete,
      compareVersions: vi.fn(),
    }),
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
    ...["files", "images"].map((name) => ({
      type: "file",
      name,
      label: name,
      optional: true,
      multiple: true,
    })),
  ],
} as unknown as SchemaDefinition;

const conflict = (version: number) =>
  new FsRequestError("changed", 409, undefined, {
    code: "version_conflict",
    data: { version, actor_id: "u1", actor_type: "user" },
  });

/** The version of the record on the server. 0 is a record from before versions. */
let newest = 0;
const accept = (options?: UpdateOptions) => {
  const base = options?.baseVersion;
  if (base !== undefined && base !== newest) throw conflict(newest);
  newest += newest === 0 ? 2 : 1; // the first change stores the state before it too
  options?.onVersion?.(newest);
};

const onDeleted = vi.fn();
const page = (baseVersion?: number, value = "One") => (
  <>
    <ContentForm
      schemaDefinition={schemaDef}
      initialData={{ id: "p1", title: value }}
      baseVersion={baseVersion}
    />
    <ContentDeleteAction
      schemaName="post"
      id="p1"
      label="Post"
      onDeleted={onDeleted}
    />
  </>
);
const renderPage = (baseVersion?: number) => {
  newest = baseVersion ?? 0;
  return render(page(baseVersion));
};
const removeButton = (field = 0) =>
  screen.getAllByRole("button", { name: "Remove one.txt" })[field];
/** The request of a field, which saves at once. */
const removeFile = (field?: number) =>
  act(async () => {
    fireEvent.click(removeButton(field));
  });
const button = (name: string) => screen.getByRole("button", { name });
const title = () => document.querySelector("#title") as HTMLInputElement;
const bases = (mock: typeof mocks.save) =>
  mock.mock.calls.map((call) => (call[2] as UpdateOptions)?.baseVersion);
const save = async () => {
  fireEvent.change(title(), { target: { value: "Mine" } });
  await act(async () => {
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
  });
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
  const update = async (_: unknown, data: object, options?: UpdateOptions) => {
    accept(options);
    return data;
  };
  mocks.save.mockImplementation(update);
  mocks.update.mockImplementation(update);
  mocks.delete.mockImplementation(async (_: unknown, options?: UpdateOptions) =>
    accept(options),
  );
});

describe("the version of an open record", () => {
  test("goes on with the requests of its own fields", async () => {
    renderPage(3);
    await removeFile();
    await removeFile(1);
    await save();
    expect(bases(mocks.update)).toEqual([3, 4]);
    expect(bases(mocks.save)).toEqual([5]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("goes on if the record is from before versions", async () => {
    renderPage(0);
    await removeFile();
    await save();
    expect(bases(mocks.update)).toEqual([0]);
    expect(bases(mocks.save)).toEqual([2]);
    await remove();
    expect(onDeleted).toHaveBeenCalledOnce();
  });

  test("does not go back if the page has loaded an older one", async () => {
    const { rerender } = renderPage(3);
    await save();
    await removeFile();
    // The answer to the load after the save comes after the request of the field.
    rerender(page(4, "Mine"));
    await removeFile(1);
    expect(bases(mocks.update)).toEqual([4, 5]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("is not sent without versions, and nothing waits", async () => {
    renderPage();
    mocks.update.mockReturnValueOnce(new Promise(() => {}));
    await removeFile();
    await removeFile(1);
    await save();
    expect(bases(mocks.update)).toEqual([undefined, undefined]);
    expect(mocks.save.mock.calls[0][2]).toBeUndefined();
  });
});

describe("requests of an open record at once", () => {
  test("go one after another, also if the first answer is late", async () => {
    renderPage(3);
    let answer = () => {};
    mocks.update.mockImplementationOnce(
      async (_: unknown, data: object, options?: UpdateOptions) => {
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
        accept(options);
        return data;
      },
    );
    await removeFile();
    await removeFile(1);
    await save();
    await remove();
    expect(mocks.update).toHaveBeenCalledOnce();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(mocks.delete).not.toHaveBeenCalled();
    for (const field of [0, 1]) {
      // The dialog of the delete hides the page from the roles.
      const waiting = document.querySelectorAll('[title="Remove"]')[field];
      expect(waiting.getAttribute("aria-busy")).toBe("true");
      expect((waiting as HTMLButtonElement).disabled).toBe(true);
    }

    await act(async () => answer());
    expect(bases(mocks.update)).toEqual([3, 4]);
    expect(bases(mocks.save)).toEqual([5]);
    expect(mocks.delete).toHaveBeenCalledWith("p1", { baseVersion: 6 });
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  test("go on after one that has failed", async () => {
    renderPage(3);
    mocks.update.mockRejectedValueOnce(new Error("offline"));
    await removeFile();
    expect(mocks.toastError.mock.calls[0][0]).toContain("offline");
    await removeFile(1);
    expect(bases(mocks.update)).toEqual([3, 3]);
  });
});

describe("someone else has changed the open record", () => {
  test("a field that saves at once asks too, and can go on", async () => {
    renderPage(3);
    fireEvent.change(title(), { target: { value: "Mine" } });
    newest = 5;
    await removeFile();
    expect(screen.getByRole("dialog").textContent).toContain(
      "Someone else has changed this record",
    );
    await act(async () => fireEvent.click(button("Overwrite")));
    expect(bases(mocks.update)).toEqual([3, 5]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(title().value).toBe("Mine");
    expect(mocks.save).not.toHaveBeenCalled();
    await save();
    expect(bases(mocks.save)).toEqual([6]);
  });

  test("a field that saves at once changes nothing if the user goes back", async () => {
    renderPage(3);
    fireEvent.change(title(), { target: { value: "Mine" } });
    newest = 5;
    await removeFile();
    await act(async () => fireEvent.click(button("Keep editing")));
    expect(title().value).toBe("Mine");
    expect(newest).toBe(5);
    expect(removeButton().hasAttribute("disabled")).toBe(false);
    expect(mocks.toastError.mock.calls[0][0]).toContain("Failed to detach");
    await save();
    expect(bases(mocks.save)).toEqual([3]);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  test("it asks again if there was one more change", async () => {
    renderPage(3);
    newest = 5;
    await removeFile();
    newest = 6;
    await act(async () => fireEvent.click(button("Overwrite")));
    expect(screen.getByRole("dialog")).toBeTruthy();
    await act(async () => fireEvent.click(button("Overwrite")));
    expect(bases(mocks.update)).toEqual([3, 5, 6]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("deleting an open record", () => {
  test("is based on the version that the page shows", async () => {
    renderPage(3);
    await removeFile();
    await remove();
    expect(mocks.delete).toHaveBeenCalledWith("p1", { baseVersion: 4 });
    await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce());
  });

  test("tells that someone else has changed it", async () => {
    renderPage(3);
    newest = 5;
    await remove();
    expect(mocks.toastError.mock.calls[0][0]).toContain(
      "Someone else has changed",
    );
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
