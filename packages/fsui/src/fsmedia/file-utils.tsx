import { isPrivateFileURL } from "fastschema";

import type { FsFile, FsFileUploadError } from "fastschema";

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
}

export function getFileTypeCategory(
  type: string,
): "image" | "video" | "document" | "other" {
  const mimeType = type.toLowerCase();
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (
    mimeType.includes("pdf") ||
    mimeType.includes("document") ||
    mimeType.includes("text") ||
    mimeType.includes("word") ||
    mimeType.includes("excel") ||
    mimeType.includes("powerpoint")
  ) {
    return "document";
  }
  return "other";
}

export function getFileIcon(type: string): string {
  const category = getFileTypeCategory(type);
  switch (category) {
    case "image": {
      return "image";
    }
    case "video": {
      return "video";
    }
    case "document": {
      return "file-text";
    }
    default: {
      return "file";
    }
  }
}

export function isImageFile(file: FsFile): boolean {
  return getFileTypeCategory(file.type) === "image";
}

/** Reports whether the link to a file works only for a short time. */
export function isPrivateFile(file: FsFile): boolean {
  return isPrivateFileURL(file.url);
}

/** Why a private file can not be used in a text. */
export const PRIVATE_IN_TEXT =
  "The link to a private file expires, so readers of the text would not see it. Use a public file.";

const MAX_LISTED_ERRORS = 5;

/** One line per refused file, with the reason that the server gave. */
export function describeUploadErrors(errors: FsFileUploadError[]): string {
  const lines = errors
    .slice(0, MAX_LISTED_ERRORS)
    .map(({ name, error }) => `${name}: ${error || "The upload failed"}`);
  const rest = errors.length - lines.length;
  if (rest > 0) lines.push(`and ${rest} more`);
  return lines.join("\n");
}
