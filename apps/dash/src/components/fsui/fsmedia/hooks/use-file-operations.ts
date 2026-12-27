import { useFastSchema } from "fastschema/react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { describeUploadErrors } from "../file-utils";

import type { FileDeleteDialogProps } from "../file-delete-dialog";
import type { FsFile } from "fastschema";

export interface UseFileOperationsOptions {
  selectionMode?: "single" | "multiple";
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
  /** Without the name of a disk, the files are saved on the default disk. */
  handleUpload: (files: File[], disk?: string) => Promise<void>;
  /** Asks for a confirmation. Render FileDeleteDialog with deleteDialog. */
  handleDelete: (files: FsFile | FsFile[]) => void;
  deleteDialog: FileDeleteDialogProps;
  handleRegisterURL: (input: RegisterURLInput) => Promise<boolean>;
}

export function useFileOperations({
  selectionMode = "single",
  setSelectedFiles,
  onRefetch,
}: UseFileOperationsOptions): UseFileOperationsReturn {
  const { fastschema } = useFastSchema();
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [filesToDelete, setFilesToDelete] = useState<FsFile[]>([]);

  const handleUpload = useCallback(
    async (files: File[], disk?: string) => {
      setIsUploading(true);
      try {
        const uploadResult = await fastschema.file().upload(files, { disk });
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
          toast.error(`Failed to upload ${uploadResult.error.length} file(s)`, {
            description: describeUploadErrors(uploadResult.error),
            descriptionClassName: "break-words whitespace-pre-line",
            duration: 10_000,
          });
        }
      } catch (error) {
        toast.error(`Upload failed: ${(error as Error).message}`);
      } finally {
        setIsUploading(false);
      }
    },
    [fastschema, onRefetch, selectionMode, setSelectedFiles],
  );

  const handleDelete = useCallback((files: FsFile | FsFile[]) => {
    setFilesToDelete(Array.isArray(files) ? files : [files]);
  }, []);

  const confirmDelete = useCallback(async () => {
    const ids = filesToDelete.flatMap(({ id }) => (id === undefined ? [] : id));
    const isDeleted = ({ id }: FsFile) => id !== undefined && ids.includes(id);
    setIsDeleting(true);
    try {
      await fastschema.file().deleteFiles(ids);
      toast.success(`Successfully deleted ${ids.length} file(s)`);
    } catch (error) {
      toast.error(`Delete failed: ${(error as Error).message}`);
    } finally {
      // The server can fail after it deleted a part of the files, so the list
      // is loaded again and nothing deleted stays selected in both cases.
      setSelectedFiles?.((prev) => prev.filter((f) => !isDeleted(f)));
      setFilesToDelete([]);
      setIsDeleting(false);
      onRefetch?.();
    }
  }, [fastschema, filesToDelete, onRefetch, setSelectedFiles]);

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
    deleteDialog: {
      files: filesToDelete,
      isDeleting,
      onCancel: () => setFilesToDelete([]),
      onConfirm: confirmDelete,
    },
    handleRegisterURL,
  };
}
