import { isPrivateFile } from "fastschema";
import { Image as ImageIcon, Video, FileText, File } from "lucide-react";
import { Fragment, useMemo } from "react";

import { cn } from "@/lib/utils";

import { Loading } from "../fscommon";

import { FileImage } from "./file-image";
import { getFileIcon, isImageFile } from "./file-utils";
import { PrivateMark } from "./private-mark";

import type { FsFile, PKType } from "fastschema";

const iconMap = {
  image: ImageIcon,
  video: Video,
  "file-text": FileText,
  file: File,
};

interface FileGridProps {
  files: FsFile[];
  selectedFileId?: PKType;
  selectedFileIds?: PKType[];
  onFileSelect?: (file: FsFile) => void;
  isLoading?: boolean;
  columns?: number;
  selectionMode?: "single" | "multiple";
}

export function FileGrid({
  files,
  selectedFileId,
  selectedFileIds,
  onFileSelect,
  isLoading = false,
  columns = 5,
  selectionMode = "single",
}: FileGridProps) {
  const gridCols = useMemo(() => {
    const colsMap: Record<number, string> = {
      2: "grid-cols-2",
      3: "grid-cols-3",
      4: "grid-cols-4",
      5: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
      6: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6",
    };
    return (
      colsMap[columns] ||
      "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
    );
  }, [columns]);

  if (isLoading) {
    return <Loading />;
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
    <div className={cn("grid gap-4", gridCols)}>
      {files.map((file) => {
        const isSelected =
          selectionMode === "multiple"
            ? (selectedFileIds?.includes(file.id as PKType) ?? false)
            : selectedFileId === file.id;
        const Icon =
          iconMap[getFileIcon(file.type) as keyof typeof iconMap] || File;

        return (
          <button
            key={file.id}
            type="button"
            data-file-id={file.id}
            aria-pressed={isSelected}
            className="group focus-visible:ring-ring flex min-w-0 cursor-pointer flex-col gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            onClick={() => onFileSelect?.(file)}
          >
            <span
              className={cn(
                "relative block aspect-square w-full overflow-hidden rounded-lg",
                "bg-muted border-2 transition-all",
                isSelected
                  ? "border-primary ring-primary ring-2 ring-offset-2"
                  : "group-hover:border-primary/50 border-transparent",
              )}
            >
              {isImageFile(file) && file.url ? (
                <Fragment>
                  <FileImage
                    file={file}
                    className="h-full w-full object-cover"
                    fallback={
                      <span className="flex h-full w-full items-center justify-center">
                        <Icon className="text-muted-foreground size-12" />
                      </span>
                    }
                  />
                  {isSelected && (
                    <span className="bg-primary/20 absolute inset-0" />
                  )}
                </Fragment>
              ) : (
                <span className="bg-muted flex h-full w-full items-center justify-center">
                  <Icon className="text-muted-foreground size-12" />
                </span>
              )}
              {isPrivateFile(file) && <PrivateMark />}
              {isSelected && (
                <span className="bg-primary text-primary-foreground absolute top-2 right-2 flex size-5 items-center justify-center rounded-full">
                  <svg
                    className="size-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </span>
              )}
            </span>
            <span className="w-full truncate text-center text-xs font-medium">
              {file.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
