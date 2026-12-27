import { describe, expect, test } from "vitest";

import { pickThumbnail } from "./thumbnails";

import type { FsThumbnailSize } from "fastschema";

const sizes: Record<string, FsThumbnailSize> = {
  small: { width: 150, height: 150, fit: "inside" },
  square: { width: 200, height: 200, fit: "cover" },
  banner: { width: 1200, height: 300, fit: "cover" },
  wide: { width: 600, fit: "inside" },
  large: { width: 1600, height: 1600, fit: "inside" },
};
const urls = Object.fromEntries(Object.keys(sizes).map((name) => [name, name]));
const pick = (
  width: number,
  height: number,
  fit: "cover" | "contain",
  pixelRatio = 1,
) => pickThumbnail(urls, sizes, { width, height, fit }, pixelRatio);

describe("pickThumbnail", () => {
  test("uses the smallest size that is large enough", () => {
    expect(pick(32, 32, "contain")).toBe("small");
    expect(pick(150, 150, "contain")).toBe("small");
    expect(pick(151, 100, "contain")).toBe("wide");
    expect(pick(700, 400, "contain")).toBe("large");
    expect(pick(1601, 400, "contain")).toBeUndefined();
  });

  test("needs more pixels for a dense screen", () => {
    expect(pick(100, 100, "contain", 2)).toBe("wide");
    expect(pick(600, 400, "contain", 3)).toBeUndefined();
  });

  // The short side of a photo fills the box, and it is shorter than the size says.
  test("leaves room for the short side of an image that is cropped", () => {
    expect(pick(100, 100, "cover")).toBe("small");
    expect(pick(101, 101, "cover")).toBe("square");
    expect(pick(201, 201, "cover")).toBe("wide");
  });

  test("does not use a cropped image where all of it is shown", () => {
    expect(pick(180, 180, "contain")).toBe("wide");
  });

  test("uses a cropped image only in a box of the same shape", () => {
    expect(pick(180, 90, "cover")).toBe("wide");
    expect(pick(1200, 300, "cover")).toBe("banner");
  });

  test("only uses sizes that the file has", () => {
    const box = { width: 32, height: 32, fit: "contain" } as const;
    expect(pickThumbnail({ large: "large" }, sizes, box)).toBe("large");
    expect(pickThumbnail({ other: "other" }, sizes, box)).toBeUndefined();
    expect(pickThumbnail({}, sizes, box)).toBeUndefined();
    expect(pickThumbnail(undefined, sizes, box)).toBeUndefined();
    expect(pickThumbnail(urls, undefined, box)).toBeUndefined();
  });
});
