import {
  Image as ImageIcon,
  Video,
  FileText,
  File,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/components/ui/utils";

import { formatFileSize, getFileIcon, isImageFile } from "./utils";

import type { FsFile } from "fastschema";

const iconMap = {
  image: ImageIcon,
  video: Video,
  "file-text": FileText,
  file: File,
};

interface FileListProps {
  files: FsFile[];
  selectedFileId?: number;
  selectedFileIds?: number[];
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
            ? (selectedFileIds?.includes(file.id as number) ?? false)
            : selectedFileId === file.id;
        const Icon =
          iconMap[getFileIcon(file.type) as keyof typeof iconMap] || File;

        return (
          <div
            key={file.id}
            className={cn(
              "flex cursor-pointer items-center gap-4 rounded-lg border p-3 transition-colors",
              isSelected ? "bg-primary/10 border-primary" : "hover:bg-muted/50",
            )}
            onClick={() => onFileSelect?.(file)}
          >
            <div className="bg-muted relative size-12 flex-shrink-0 overflow-hidden rounded">
              {isImageFile(file) && file.url ? (
                <img
                  src={file.url}
                  alt={file.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Icon className="text-muted-foreground size-6" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-muted-foreground text-xs">
                {formatFileSize(file.size)} • {file.type}
              </p>
            </div>
            {onFileDelete && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="size-8"
                onClick={(e) => {
                  e.stopPropagation();
                  onFileDelete(file);
                }}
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
