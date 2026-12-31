import * as z from "zod";

import { userSchema } from "./auth";

import type { Filter } from "../types";

export type FileListViewMode = "grid" | "list";
export type FileTypeFilter = "all" | "image" | "video" | "audio" | "document";

export const fileSchema = z.object({
  id: z.union([z.number(), z.string()]).optional(),
  disk: z.string(),
  name: z.string(),
  path: z.string(),
  type: z.string(),
  size: z.number(),
  owner_id: z.string().optional().nullable(),
  user_id: z.number().optional().nullable().readonly(),
  get user() {
    return userSchema.readonly();
  },
  url: z.string().optional().readonly(),
  /** The URLs of the small versions of an image, by the names of their sizes. */
  thumbnails: z.record(z.string(), z.string()).optional().readonly(),
  created_at: z.string().optional().nullable(),
  updated_at: z.string().optional().nullable(),
  deleted_at: z.string().optional().nullable(),
});

export type FsFile = z.infer<typeof fileSchema>;

/** A size of thumbnails. Without one of the sides, the shape of the image decides it. */
export interface FsThumbnailSize {
  width?: number;
  height?: number;
  /** `inside` shows all of the image, `cover` cuts off what does not fit. */
  fit: "inside" | "cover";
}

/** A file that the server did not accept. `error` is the reason. */
export type FsFileUploadError = FsFile & { error?: string };

export interface FsFilesUploadResult {
  success: FsFile[];
  error: FsFileUploadError[];
}

/** The disks that the user can choose for an upload. */
export interface FsFileDisks {
  private: string[];
  /** Files that are uploaded without the name of a disk are private, too. */
  default_private: boolean;
  /** The user can upload files without the name of a disk. */
  default_allowed: boolean;
}

export interface FsFileUploadOptions {
  /** The default disk, or a private disk of the server. */
  disk?: string;
}

export interface FsFileURLOptions {
  /** The link to a private file saves the file instead of showing it. */
  download?: boolean;
}

/**
 * Reports whether the URL of a file is a link that works only for a short time,
 * so it must not be stored. An external file has its URL as the path, and it is
 * never private.
 */
export const isPrivateFile = ({ id, path, url }: FsFile): boolean =>
  !!path &&
  !/^https?:/i.test(path) &&
  !!url?.includes(`/file/content/${id}?`) &&
  /[?&]signature=/.test(url);

/**
 * The plain columns of a file. Without them a list reads every relation of the
 * file schema, and the server refuses the whole request if the user may not
 * read one of the related schemas. The server adds `url` by itself.
 */
export const FILE_COLUMNS = [
  "id",
  "disk",
  "name",
  "path",
  "type",
  "size",
  "created_at",
];

const fileTypeLabels: Record<FileTypeFilter, string> = {
  all: "All files",
  image: "Images only",
  video: "Videos only",
  audio: "Audio only",
  document: "Documents only",
};

export const getFileTypeLabel = (type: FileTypeFilter): string => {
  return fileTypeLabels[type] ?? "All files";
};

export const fileFilterTypeMap: Record<FileTypeFilter, string> = {
  all: "",
  image: "image/",
  video: "video/",
  audio: "audio/",
  document: "application/",
};

export const createFileTypeFilter = (type: FileTypeFilter) => {
  return type === "all"
    ? undefined
    : { type: { $like: `${fileFilterTypeMap[type]}%` } };
};

export const createRelationFileFilter = ({
  isEditMode,
  mode,
  backRefFieldName,
  pkValue,
  typeFilter,
}: {
  isEditMode: boolean;
  mode: "attached" | "available";
  backRefFieldName?: string;
  pkValue?: number | string;
  typeFilter?: ReturnType<typeof createFileTypeFilter>;
}): Filter | undefined => {
  if (!isEditMode || !backRefFieldName) {
    return typeFilter;
  }

  const op = mode === "attached" ? "$eq" : "$neq";
  const baseFilter = { [backRefFieldName]: { [op]: pkValue } };
  if (typeFilter) {
    return { $and: [baseFilter, typeFilter] };
  }

  return baseFilter;
};
