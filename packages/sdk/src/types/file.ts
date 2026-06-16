import * as z from "zod";

import { userSchema } from "./auth";

import type { Filter } from "../types";

export type FileListViewMode = "grid" | "list";
export type FileTypeFilter = "all" | "image" | "video" | "audio" | "document";

export const fileSchema = z.object({
  id: z.number().optional(),
  disk: z.string(),
  name: z.string(),
  path: z.string(),
  type: z.string(),
  size: z.number(),
  user_id: z.number().optional().nullable().readonly(),
  get user() {
    return userSchema.readonly();
  },
  url: z.string().optional().readonly(),
  created_at: z.string().optional().nullable(),
  updated_at: z.string().optional().nullable(),
  deleted_at: z.string().optional().nullable(),
});

export type FsFile = z.infer<typeof fileSchema>;

export interface FsFilesUploadResult {
  success: FsFile[];
  error: FsFile[];
}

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
    return undefined;
  }

  const op = mode === "attached" ? "$eq" : "$neq";
  const baseFilter = { [backRefFieldName]: { [op]: pkValue } };
  if (typeFilter) {
    return { $and: [baseFilter, typeFilter] };
  }

  return baseFilter;
};
