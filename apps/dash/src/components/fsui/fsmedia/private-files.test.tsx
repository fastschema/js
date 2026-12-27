import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { FilePickerModal } from "./file-picker-modal";
import { PRIVATE_IN_TEXT } from "./file-utils";
import { MediaLibrary } from "./media-library";

import type { FsFile } from "fastschema";
import type { ReactNode } from "react";

const get = vi.fn();
const disks = vi.fn();
const getURL = vi.fn();
const upload = vi.fn();

const link = (expires: number) =>
  `https://example.com/api/file/content/f1?expires=${expires}&signature=abc`;
const privateFile = {
  id: "f1",
  name: "secret.png",
  type: "image/png",
  size: 5,
  path: "secret.png",
  disk: "documents",
  url: link(1),
} as unknown as FsFile;
const publicFile = {
  ...privateFile,
  id: "f2",
  name: "open.png",
  disk: "public",
  url: "https://example.com/files/open.png",
} as FsFile;

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => undefined;
  Element.prototype.hasPointerCapture ??= () => false;
});
beforeEach(() => {
  get.mockReset().mockResolvedValue({
    total: 2,
    last_page: 1,
    current_page: 1,
    items: [privateFile, publicFile],
  });
  disks
    .mockReset()
    .mockResolvedValue({ private: ["documents"], default_private: false });
  getURL.mockReset().mockResolvedValue(link(2));
  upload.mockReset().mockResolvedValue({ success: [], error: [] });
});
afterEach(cleanup);

const context = {
  fastschema: {
    schema: () => ({ get, definition: () => ({ fields: [] }) }),
    file: () => ({ disks, getURL, upload }),
  },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

const show = (children: ReactNode) =>
  render(
    <FastSchemaContext.Provider value={context}>
      {children}
    </FastSchemaContext.Provider>,
  );

const imageOf = (name: string) =>
  screen.getByText(name).closest("button")?.querySelector("img");

const uploadFile = () => {
  const input = document.querySelector('input[type="file"]');
  fireEvent.change(input as Element, {
    target: { files: [new File(["a"], "a.txt")] },
  });
};

test("marks only private files", async () => {
  show(<MediaLibrary showUploadOnTop />);
  await screen.findByText("secret.png");
  expect(screen.getAllByText("Private file")).toHaveLength(1);
  expect(
    screen.getByText("Private file").closest("button")?.textContent,
  ).toContain("secret.png");
});

test("asks for a new link when a preview has expired, but only once", async () => {
  show(<MediaLibrary />);
  await screen.findByText("secret.png");
  fireEvent.error(imageOf("open.png") as Element);
  expect(getURL).not.toHaveBeenCalled();
  fireEvent.error(imageOf("secret.png") as Element);
  await waitFor(() =>
    expect(imageOf("secret.png")?.getAttribute("src")).toBe(link(2)),
  );
  fireEvent.error(imageOf("secret.png") as Element);
  await waitFor(() => expect(imageOf("secret.png")).toBeNull());
  expect(getURL).toHaveBeenCalledTimes(1);
});

test("opens a private file with a new link", async () => {
  show(<MediaLibrary />);
  fireEvent.click(await screen.findByText("secret.png"));
  const replace = vi.fn();
  const tab = { opener: window, location: { replace }, close: vi.fn() };
  const open = vi
    .spyOn(window, "open")
    .mockReturnValue(tab as unknown as Window);
  fireEvent.click(await screen.findByRole("button", { name: "Open" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith(link(2)));
  expect(tab.opener).toBeNull();
  open.mockRestore();
});

test("uploads to the private disk that is selected", async () => {
  show(<MediaLibrary showUploadOnTop />);
  const select = await screen.findByLabelText("Upload as");
  expect(select.textContent).toBe("Public");
  uploadFile();
  await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
  expect(upload.mock.calls[0][1]).toEqual({ disk: "" });

  await waitFor(() => expect(select.hasAttribute("disabled")).toBe(false));
  fireEvent.keyDown(select, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: "Private" }));
  uploadFile();
  await waitFor(() => expect(upload).toHaveBeenCalledTimes(2));
  expect(upload.mock.calls[1][1]).toEqual({ disk: "documents" });
});

test.each([
  ["none is configured", { private: [], default_private: false }],
  ["the server refuses to tell", undefined],
])("shows no choice of the disk if %s", async (_, result) => {
  if (result) disks.mockResolvedValue(result);
  else disks.mockRejectedValue(new Error("Forbidden"));
  show(<MediaLibrary showUploadOnTop />);
  await screen.findByText("open.png");
  await waitFor(() => expect(disks).toHaveBeenCalled());
  expect(screen.queryByText("Upload as")).toBeNull();
});

test("a text takes only public files", async () => {
  const onFileSelect = vi.fn();
  show(
    <FilePickerModal
      open
      publicOnly
      onFileSelect={onFileSelect}
    />,
  );
  fireEvent.click(await screen.findByText("secret.png"));
  expect((await screen.findByRole("alert")).textContent).toBe(PRIVATE_IN_TEXT);
  const select = () =>
    screen.getByRole<HTMLButtonElement>("button", { name: "Select 1 File" });
  expect(select().disabled).toBe(true);
  expect(screen.queryByText("Upload as")).toBeNull();

  fireEvent.click(screen.getByText("open.png"));
  await waitFor(() => expect(select().disabled).toBe(false));
  fireEvent.click(select());
  expect(onFileSelect).toHaveBeenCalledWith(publicFile);
});

test("a text gets no upload if the default disk is private", async () => {
  disks.mockResolvedValue({ private: ["documents"], default_private: true });
  show(
    <FilePickerModal
      open
      publicOnly
    />,
  );
  expect(await screen.findByText(PRIVATE_IN_TEXT)).toBeTruthy();
  expect(document.querySelector('input[type="file"]')).toBeNull();
});
