
import { useFastSchema } from "fastschema/react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import type { FsFile } from "fastschema";

export interface UseFileOperationsOptions {
  selectionMode?: "single" | "multiple";
  selectedFiles?: FsFile[];
  setSelectedFiles?: (files: FsFile[] | ((prev: FsFile[]) => FsFile[])) => void;
  onRefetch?: () => void;
}

export interface RegisterURLInput {
  url: string;
  name?: string;
  type?: string;
  size?: number;
}

export interface UseFileOperationsReturn {
  isUploading: boolean;
  handleUpload: (files: File[]) => Promise<void>;
  handleDelete: (file: FsFile) => Promise<void>;
  handleRegisterURL: (input: RegisterURLInput) => Promise<boolean>;
}

export function useFileOperations({
  selectionMode = "single",
  selectedFiles = [],
  setSelectedFiles,
  onRefetch,
}: UseFileOperationsOptions): UseFileOperationsReturn {
  const { fastschema } = useFastSchema();
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = useCallback(
    async (files: File[]) => {
      setIsUploading(true);
      try {
        const uploadResult = await fastschema.file().upload(files);
        if (uploadResult.success.length > 0) {
          toast.success(
            `Successfully uploaded ${uploadResult.success.length} file(s)`,
          );
          onRefetch?.();
          if (uploadResult.success.length === 1 && setSelectedFiles) {
            const uploadedFile = uploadResult.success[0] as FsFile;
            if (selectionMode === "single") {
              setSelectedFiles([uploadedFile]);
            } else {
              setSelectedFiles((prev) => [...prev, uploadedFile]);
            }
          }
        }
        if (uploadResult.error.length > 0) {
          toast.error(`Failed to upload ${uploadResult.error.length} file(s)`);
        }
      } catch (error) {
        toast.error(`Upload failed: ${(error as Error).message}`);
      } finally {
        setIsUploading(false);
      }
    },
    [fastschema, onRefetch, selectionMode, setSelectedFiles],
  );

  const handleDelete = useCallback(
    async (file: FsFile) => {
      if (!file.id) {
        return;
      }

      // eslint-disable-next-line no-alert
      if (!confirm(`Are you sure you want to delete "${file.name}"?`)) {
        return;
      }

      const wasSelected = selectedFiles.some((f) => f.id === file.id);
      if (wasSelected && setSelectedFiles) {
        setSelectedFiles((prev) => prev.filter((f) => f.id !== file.id));
      }

      try {
        await fastschema.schema("file")?.delete(file.id);
        toast.success("File deleted successfully");
        onRefetch?.();
      } catch (error) {
        // Revert optimistic update on error
        if (wasSelected && setSelectedFiles) {
          setSelectedFiles((prev) => [...prev, file]);
        }
        toast.error(`Delete failed: ${(error as Error).message}`);
      }
    },
    [fastschema, onRefetch, selectedFiles, setSelectedFiles],
  );

  const handleRegisterURL = useCallback(
    async (input: RegisterURLInput): Promise<boolean> => {
      try {
        const file = await fastschema.file().registerURL(input);
        toast.success("File added from URL");
        onRefetch?.();
        if (setSelectedFiles) {
          if (selectionMode === "single") {
            setSelectedFiles([file]);
          } else {
            setSelectedFiles((prev) => [...prev, file]);
          }
        }
        return true;
      } catch (error) {
        toast.error(`Failed to add file: ${(error as Error).message}`);
        return false;
      }
    },
    [fastschema, onRefetch, selectionMode, setSelectedFiles],
  );

  return {
    isUploading,
    handleUpload,
    handleDelete,
    handleRegisterURL,
  };
}
