import type { FsFile } from "fastschema";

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

export function isVideoFile(file: FsFile): boolean {
  return getFileTypeCategory(file.type) === "video";
}

export function isDocumentFile(file: FsFile): boolean {
  return getFileTypeCategory(file.type) === "document";
}
