import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { FileImage } from "./file-image";

import type { FsFile, FsThumbnailSize } from "fastschema";
import type { ComponentProps } from "react";

const getURL = vi.fn();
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

let side = 0;
beforeEach(() => {
  side = 150;
  getURL.mockReset().mockResolvedValue(link(2));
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
});

const show = (
  props: Partial<ComponentProps<typeof FileImage>> = {},
  thumbnails: typeof sizes | undefined = sizes,
) => {
  const value = {
    fastschema: {
      state: () => ({ appConfig: { thumbnails } }),
      file: () => ({ getURL }),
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
  expect(getURL).not.toHaveBeenCalled();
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
