import { Loader2 } from "lucide-react";

import { AlertError } from "@/components/fsui/fscommon";

import { FileGrid } from "./file-grid";
import { FileList as FileListView } from "./file-list";

import type { FileListViewMode, FsFile, PKType } from "fastschema";

interface MediaFilesProps {
  files: FsFile[];
  viewMode: FileListViewMode;
  selectionMode: "single" | "multiple";
  selectedFiles: FsFile[];
  isLoading: boolean;
  isFetching: boolean;
  error?: Error;
  onFileSelect: (file: FsFile) => void;
  onFileDelete: (file: FsFile) => void;
}

/** The files of one page, or the reason why there are none to show. */
export function MediaFiles({
  files,
  viewMode,
  selectionMode,
  selectedFiles,
  isLoading,
  isFetching,
  error,
  onFileSelect,
  onFileDelete,
}: MediaFilesProps) {
  if (error) {
    return (
      <AlertError
        title="The files could not be loaded"
        error={error}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="text-muted-foreground flex min-h-[200px] items-center justify-center gap-2">
        <Loader2 className="size-5 animate-spin" />
        <span className="text-sm">Loading...</span>
      </div>
    );
  }

  const listProps = {
    files,
    selectionMode,
    selectedFileId:
      selectionMode === "single" ? selectedFiles[0]?.id : undefined,
    selectedFileIds:
      selectionMode === "multiple"
        ? selectedFiles.map((f) => f.id as PKType)
        : undefined,
    onFileSelect,
    isLoading: isFetching,
  };

  return viewMode === "grid" ? (
    <FileGrid {...listProps} />
  ) : (
    <FileListView
      {...listProps}
      onFileDelete={onFileDelete}
    />
  );
}
