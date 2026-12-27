import { isPrivateFile } from "fastschema";
import {
  Image as ImageIcon,
  Video,
  FileText,
  File,
  Lock,
  Trash2,
} from "lucide-react";
import { Fragment } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { FileImage } from "./file-image";
import { formatFileSize, getFileIcon, isImageFile } from "./file-utils";

import type { FsFile, PKType } from "fastschema";

const iconMap = {
  image: ImageIcon,
  video: Video,
  "file-text": FileText,
  file: File,
};

interface FileListProps {
  files: FsFile[];
  selectedFileId?: PKType;
  selectedFileIds?: PKType[];
  onFileSelect?: (file: FsFile) => void;
  onFileDelete?: (file: FsFile) => void;
  isLoading?: boolean;
  selectionMode?: "single" | "multiple";
}

export function FileList({
  files,
  selectedFileId,
  selectedFileIds,
  onFileSelect,
  onFileDelete,
  isLoading = false,
  selectionMode = "single",
}: FileListProps) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            // eslint-disable-next-line react/no-array-index-key
            key={i}
            className="flex items-center gap-4 rounded-lg border p-3"
          >
            <Skeleton className="size-12 rounded" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <File className="text-muted-foreground mb-4 size-12" />
        <p className="text-muted-foreground">No files found</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {files.map((file) => {
        const isSelected =
          selectionMode === "multiple"
            ? (selectedFileIds?.includes(file.id as PKType) ?? false)
            : selectedFileId === file.id;
        const Icon =
          iconMap[getFileIcon(file.type) as keyof typeof iconMap] || File;

        return (
          <div
            key={file.id}
            className={cn(
              "flex items-center gap-2 rounded-lg border pr-3 transition-colors",
              isSelected ? "bg-primary/10 border-primary" : "hover:bg-muted/50",
            )}
          >
            <button
              type="button"
              data-file-id={file.id}
              aria-pressed={isSelected}
              className="focus-visible:ring-ring flex min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-lg p-3 text-left outline-none focus-visible:ring-2"
              onClick={() => onFileSelect?.(file)}
            >
              <span className="bg-muted relative size-12 flex-shrink-0 overflow-hidden rounded">
                {isImageFile(file) && file.url ? (
                  <FileImage
                    file={file}
                    className="h-full w-full object-cover"
                    fallback={
                      <span className="flex h-full w-full items-center justify-center">
                        <Icon className="text-muted-foreground size-6" />
                      </span>
                    }
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center">
                    <Icon className="text-muted-foreground size-6" />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {file.name}
                </span>
                <span className="text-muted-foreground block truncate text-xs">
                  {isPrivateFile(file) && (
                    <Fragment>
                      <Lock className="mr-1 inline size-3" />
                      {"Private \u2022 "}
                    </Fragment>
                  )}
                  {formatFileSize(file.size)} • {file.type}
                </span>
              </span>
            </button>
            {onFileDelete && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="size-8"
                aria-label={`Delete ${file.name}`}
                onClick={() => onFileDelete(file)}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
