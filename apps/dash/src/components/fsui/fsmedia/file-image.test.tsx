import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { FileImage } from "./file-image";

import type { FsFile, FsThumbnailSize } from "fastschema";
import type { ComponentProps } from "react";

const getLinks = vi.fn();
const origin = "https://example.com";
const sizes: Record<string, FsThumbnailSize> = {
  small: { width: 300, height: 300, fit: "inside" },
  large: { width: 1200, height: 1200, fit: "inside" },
};
const file = {
  id: "f1",
  name: "a.png",
  type: "image/png",
  size: 5,
  path: "a.png",
  disk: "public",
  url: `${origin}/files/a.png`,
  thumbnails: { small: `${origin}/small`, large: `${origin}/large` },
} as unknown as FsFile;
const link = (expires: number) =>
  `${origin}/api/file/content/f1?expires=${expires}&signature=abc`;
const FAR = 99_999_999_999;
const thumbnail = (name: string, expires: number) =>
  `${origin}/${name}?expires=${expires}&signature=abc`;
const privateFile = (expires: number) => ({
  ...file,
  url: link(expires),
  thumbnails: {
    small: thumbnail("small", expires),
    large: thumbnail("large", expires),
  },
});

/** Tells the component that its place has another size now. */
let resize = () => {};
const resizeTo = (to: number) => {
  side = to;
  act(() => resize());
};

let side = 0;
beforeEach(() => {
  side = 150;
  getLinks.mockReset().mockResolvedValue({ url: link(2) });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {
        resize = () => {};
      }
    },
  );
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(
    () => side,
  );
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(
    () => side,
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const show = (
  props: Partial<ComponentProps<typeof FileImage>> = {},
  thumbnails: typeof sizes | undefined = sizes,
) => {
  const value = {
    fastschema: {
      state: () => ({ appConfig: { thumbnails } }),
      file: () => ({ getLinks }),
    },
  } as unknown as FastSchemaContextType;
  const { container } = render(
    <FastSchemaContext.Provider value={value}>
      <FileImage
        file={file}
        {...props}
      />
    </FastSchemaContext.Provider>,
  );
  const image = () => container.querySelector("img");
  return { image, src: () => image()?.getAttribute("src") };
};

test("shows a thumbnail that is large enough for its place", () => {
  expect(show().src()).toBe(`${origin}/small`);
  side = 500;
  expect(show().src()).toBe(`${origin}/large`);
  side = 2000;
  expect(show().src()).toBe(file.url);
});

test("uses the given size of its place", () => {
  side = 2000;
  const box = { width: 32, height: 32 };
  expect(show({ box, fit: "contain" }).src()).toBe(`${origin}/small`);
});

test("shows the original without thumbnails", () => {
  expect(show({ file: { ...file, thumbnails: undefined } }).src()).toBe(
    file.url,
  );
  cleanup();
  expect(show({}, {}).src()).toBe(file.url);
});

test("shows the original if the thumbnail does not load", async () => {
  const { image, src } = show();
  fireEvent.error(image()!);
  await waitFor(() => expect(src()).toBe(file.url));
  // It is not a private file, so there is nothing else to try.
  fireEvent.error(image()!);
  expect(src()).toBe(file.url);
  expect(getLinks).not.toHaveBeenCalled();
});

test("gets a new link when those of a private file have expired", async () => {
  const { image, src } = show({
    file: { ...file, url: link(1) },
    fallback: <p>broken</p>,
  });
  expect(src()).toBe(`${origin}/small`);
  fireEvent.error(image()!);
  await waitFor(() => expect(src()).toBe(link(1)));
  fireEvent.error(image()!);
  await waitFor(() => expect(src()).toBe(link(2)));
  fireEvent.error(image()!);
  await waitFor(() => expect(image()).toBeNull());
});

test("gets new thumbnails without loading the original", async () => {
  getLinks.mockResolvedValue(privateFile(FAR));
  const { image, src } = show({ file: privateFile(1) });
  expect(src()).toBe(thumbnail("small", 1));
  fireEvent.error(image()!);
  await waitFor(() => expect(src()).toBe(thumbnail("small", FAR)));
  expect(getLinks).toHaveBeenCalledTimes(1);

  // The new one can fail for another reason.
  fireEvent.error(image()!);
  await waitFor(() => expect(src()).toBe(link(FAR)));
  fireEvent.error(image()!);
  await waitFor(() => expect(image()).toBeNull());
  expect(getLinks).toHaveBeenCalledTimes(1);
});

test("gets new links again when the new ones have expired too", async () => {
  getLinks.mockResolvedValue(privateFile(2));
  const { image, src } = show({ file: privateFile(1) });
  fireEvent.error(image()!);
  await waitFor(() => expect(src()).toBe(thumbnail("small", 2)));
  getLinks.mockResolvedValue(privateFile(FAR));
  fireEvent.error(image()!);
  await waitFor(() => expect(src()).toBe(thumbnail("small", FAR)));
});

test("does not ask for new links if the thumbnail has not expired", async () => {
  const { image, src } = show({ file: privateFile(FAR) });
  fireEvent.error(image()!);
  await waitFor(() => expect(src()).toBe(link(FAR)));
  expect(getLinks).not.toHaveBeenCalled();
});

test("tries the original if there are no new links", async () => {
  // The clock of the browser is wrong.
  getLinks.mockResolvedValue(privateFile(1));
  const wrongClock = show({ file: privateFile(1) });
  fireEvent.error(wrongClock.image()!);
  await waitFor(() => expect(wrongClock.src()).toBe(link(1)));

  cleanup();
  getLinks.mockRejectedValue(new Error("offline"));
  const offline = show({ file: privateFile(1) });
  fireEvent.error(offline.image()!);
  await waitFor(() => expect(offline.src()).toBe(link(1)));
});

test("loads a larger thumbnail when its place grows", () => {
  const { src } = show();
  expect(src()).toBe(`${origin}/small`);
  resizeTo(500);
  expect(src()).toBe(`${origin}/large`);
  // The large one is there already.
  resizeTo(100);
  expect(src()).toBe(`${origin}/large`);
});

test("waits until its place is visible", () => {
  side = 0;
  const { src } = show();
  expect(src()).toBeNull();
  resizeTo(500);
  expect(src()).toBe(`${origin}/large`);
});
