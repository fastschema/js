import { Upload, CloudUpload } from "lucide-react";
import { useRef, useState, useCallback } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/utils";

interface FileUploadProps {
  onUpload: (files: File[]) => Promise<void>;
  className?: string;
  multiple?: boolean;
  accept?: string;
}

export function FileUpload({
  onUpload,
  className,
  multiple = true,
  accept,
}: FileUploadProps) {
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
          await onUpload(files);
        } finally {
          setIsUploading(false);
        }
      }
    },
    [onUpload],
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) {
        setIsUploading(true);
        try {
          await onUpload(files);
        } finally {
          setIsUploading(false);
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
        }
      }
    },
    [onUpload],
  );

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center rounded-xl border-1 border-dashed p-4 text-center transition-colors",
        isDragging
          ? "border-primary bg-primary/10"
          : "border-muted-foreground/25 bg-muted/50",
        className,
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
    </div>
  );
}
