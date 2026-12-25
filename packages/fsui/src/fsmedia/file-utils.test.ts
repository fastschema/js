import { describe, expect, test } from "vitest";

import type { FsFile } from "fastschema";

import {
  describeUploadErrors,
  formatFileSize,
  getFileIcon,
  getFileTypeCategory,
  isImageFile,
} from "./file-utils";

const fileOfType = (type: string) => ({ type }) as FsFile;

describe("formatFileSize", () => {
  test("returns '0 Bytes' for zero", () => {
    expect(formatFileSize(0)).toBe("0 Bytes");
  });

  test("formats bytes", () => {
    expect(formatFileSize(512)).toBe("512 Bytes");
  });

  test("formats kilobytes", () => {
    expect(formatFileSize(1024)).toBe("1 KB");
  });

  test("formats megabytes with rounding to two decimals", () => {
    expect(formatFileSize(1_572_864)).toBe("1.5 MB");
  });

  test("formats gigabytes", () => {
    expect(formatFileSize(1_073_741_824)).toBe("1 GB");
  });
});

describe("getFileTypeCategory", () => {
  test("classifies images", () => {
    expect(getFileTypeCategory("image/png")).toBe("image");
  });

  test("classifies videos", () => {
    expect(getFileTypeCategory("video/mp4")).toBe("video");
  });

  test("classifies common document mime types", () => {
    expect(getFileTypeCategory("application/pdf")).toBe("document");
    expect(getFileTypeCategory("application/msword")).toBe("document");
    expect(getFileTypeCategory("text/plain")).toBe("document");
  });

  test("is case-insensitive", () => {
    expect(getFileTypeCategory("IMAGE/JPEG")).toBe("image");
  });

  test("falls back to 'other'", () => {
    expect(getFileTypeCategory("application/octet-stream")).toBe("other");
  });
});

describe("getFileIcon", () => {
  test("maps each category to its icon name", () => {
    expect(getFileIcon("image/png")).toBe("image");
    expect(getFileIcon("video/mp4")).toBe("video");
    expect(getFileIcon("application/pdf")).toBe("file-text");
    expect(getFileIcon("application/zip")).toBe("file");
  });
});

describe("isImageFile", () => {
  test("is true for image files", () => {
    expect(isImageFile(fileOfType("image/gif"))).toBe(true);
  });

  test("is false for non-image files", () => {
    expect(isImageFile(fileOfType("video/mp4"))).toBe(false);
  });
});

describe("describeUploadErrors", () => {
  const refused = (name: string, error?: string) =>
    ({ name, error }) as Parameters<typeof describeUploadErrors>[0][number];

  test("names each file with the reason of the server", () => {
    expect(
      describeUploadErrors([
        refused("a.svg", "Files of this type are not allowed"),
        refused("b.txt"),
      ]),
    ).toBe(
      "a.svg: Files of this type are not allowed\nb.txt: The upload failed",
    );
  });

  test("shortens a long list", () => {
    const text = describeUploadErrors(
      Array.from({ length: 7 }, (_, i) => refused(`${i}.svg`, "no")),
    );
    expect(text.split("\n")).toHaveLength(6);
    expect(text).toContain("and 2 more");
  });
});
