import { Upload, CloudUpload } from "lucide-react";
import { useRef, useState, useCallback } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { PRIVATE_IN_TEXT } from "./file-utils";
import { canUploadPublic, usePrivateDisks } from "./hooks/use-private-disks";
import { DEFAULT_DISK, UploadDiskSelect } from "./upload-disk-select";

interface FileUploadProps {
  /** `disk` is empty for the default disk. */
  onUpload: (files: File[], disk?: string) => Promise<void>;
  className?: string;
  multiple?: boolean;
  accept?: string;
  /** The files are for a text, so they must be public. */
  publicOnly?: boolean;
}

export function FileUpload({
  onUpload,
  className,
  multiple = true,
  accept,
  publicOnly = false,
}: FileUploadProps) {
  const disks = usePrivateDisks();
  const [selectedDisk, setSelectedDisk] = useState<string>();
  const disk =
    selectedDisk ?? (disks.default_allowed ? DEFAULT_DISK : disks.private[0]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        setIsUploading(true);
        try {
          await onUpload(files, disk);
        } finally {
          setIsUploading(false);
        }
      }
    },
    [onUpload, disk],
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) {
        setIsUploading(true);
        try {
          await onUpload(files, disk);
        } finally {
          setIsUploading(false);
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
        }
      }
    },
    [onUpload, disk],
  );

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  if (publicOnly && !canUploadPublic(disks)) {
    return <p className="text-muted-foreground text-sm">{PRIVATE_IN_TEXT}</p>;
  }

  const hasDisks = !publicOnly && disks.private.length > 0;

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center rounded-xl border-1 border-dashed p-4 text-center transition-colors",
        isDragging
          ? "border-primary bg-primary/10"
          : "border-muted-foreground/25 bg-muted/50",
        className,
        // The callers give a height for the upload area alone.
        hasDisks && "h-auto",
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        onChange={handleFileSelect}
        className="hidden"
      />
      <CloudUpload className="text-muted-foreground mb-2 size-8" />
      <p className="mb-1 text-sm font-medium">
        {isDragging ? "Drop files here" : "Drag & drop files here"}
      </p>
      <p className="text-muted-foreground mb-3 text-xs">or click to browse</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleClick}
        disabled={isUploading}
      >
        <Upload className="size-4" />
        {isUploading ? "Uploading..." : "Browse Files"}
      </Button>
      {hasDisks && (
        <UploadDiskSelect
          disks={disks}
          value={disk}
          onChange={setSelectedDisk}
          disabled={isUploading}
        />
      )}
    </div>
  );
}
