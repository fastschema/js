import {
  FILE_COLUMNS,
  type FsFile,
  type FileTypeFilter,
  type FileListViewMode,
  type PKType,
  type Entity,
  createFileTypeFilter,
  createRelationFileFilter,
} from "fastschema";
import { useContentList, useFastSchema } from "fastschema/react";
import { useState, useCallback, useMemo, useEffect } from "react";
import { toast } from "sonner";

import { useFileOperations } from "./use-file-operations";

type PickerTab = "attached" | "available";

export interface UseFilePickerTabOptions {
  open?: boolean;
  limit?: number;
  selectionMode?: "single" | "multiple";
  allowedFileType?: FileTypeFilter;
  // Edit mode props
  schemaName?: string;
  pkValue?: PKType;
  fieldName?: string;
  backRefFieldName?: string;
  // Callbacks
  onFileSelect?: (file: FsFile | FsFile[]) => void;
  onOpenChange?: (open: boolean) => void;
  onAttachDetachComplete?: () => void;
  /** Sends the change of the record, instead of `schema.update()`. */
  updateRecord?: (data: Entity) => Promise<unknown>;
}

export function useFilePickerTab({
  open,
  limit = 20,
  selectionMode = "single",
  allowedFileType = "all",
  schemaName,
  pkValue,
  fieldName,
  backRefFieldName,
  onFileSelect,
  onOpenChange,
  onAttachDetachComplete,
  updateRecord,
}: UseFilePickerTabOptions) {
  const { fastschema } = useFastSchema();
  const isEditMode = Boolean(
    pkValue && schemaName && fieldName && backRefFieldName,
  );

  const [activeTab, setActiveTab] = useState<PickerTab>("available");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<string>("-id");
  const [viewMode, setViewMode] = useState<FileListViewMode>("grid");
  const [selectedFiles, setSelectedFiles] = useState<FsFile[]>([]);
  const [isMutating, setIsMutating] = useState(false);
  const [fileTypeFilter, setFileTypeFilter] = useState(allowedFileType);
  const relationFilter = createRelationFileFilter({
    isEditMode,
    mode: activeTab,
    backRefFieldName,
    pkValue,
    typeFilter: createFileTypeFilter(fileTypeFilter),
  });

  const filter = useMemo(() => {
    if (!search) {
      return relationFilter;
    }
    const searchFilter = { name: { $like: `%${search}%` } };
    if (!relationFilter) {
      return searchFilter;
    }
    return { $and: [relationFilter, searchFilter] };
  }, [relationFilter, search]);

  const { result, isLoading, isFetching, error, reFetch } =
    useContentList<FsFile>({
      schemaName: "file",
      select: FILE_COLUMNS,
      page,
      limit,
      filter,
      sort,
      // Disable attached tab fetch in create mode
      dummy: !isEditMode && activeTab === "attached",
    });

  // Reset state when modal opens
  useEffect(() => {
    if (open) {
      setSelectedFiles([]);
      setActiveTab(isEditMode ? "attached" : "available");
      setPage(1);
    }
  }, [open, isEditMode]);

  // File operations hook
  const { handleUpload, handleDelete, deleteDialog } = useFileOperations({
    selectionMode,
    setSelectedFiles,
    onRefetch: reFetch,
  });

  // Computed values
  const selectedFile =
    selectionMode === "single" ? selectedFiles[0] || null : null;

  // Search change with page reset
  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  // Sort change with page reset
  const handleSortChange = useCallback((value: string) => {
    setSort(value);
    setPage(1);
  }, []);

  // File type filter change with page reset
  const handleFileTypeFilterChange = useCallback((value: FileTypeFilter) => {
    setFileTypeFilter(value);
    setPage(1);
  }, []);

  // File click handler
  const handleFileClick = useCallback(
    (file: FsFile) => {
      if (selectionMode === "single") {
        setSelectedFiles([file]);
      } else {
        setSelectedFiles((prev) => {
          const isSelected = prev.some((f) => f.id === file.id);
          return isSelected
            ? prev.filter((f) => f.id !== file.id)
            : [...prev, file];
        });
      }
    },
    [selectionMode],
  );

  // Tab change handler
  const handleTabChange = useCallback((tabValue: string) => {
    setActiveTab(tabValue as PickerTab);
    setSelectedFiles([]);
    setPage(1);
  }, []);

  // Attach/Detach handler
  const handleAttachDetach = useCallback(
    async (operation: "$add" | "$clear") => {
      if (
        !isEditMode ||
        selectedFiles.length === 0 ||
        !schemaName ||
        !fieldName
      ) {
        return;
      }
      setIsMutating(true);
      try {
        const data = {
          [fieldName]: {
            [operation]: selectedFiles.map((f) => ({ id: f.id })),
          },
        };
        await (updateRecord
          ? updateRecord(data)
          : fastschema.schema(schemaName)?.update(pkValue as PKType, data));
        toast.success(
          `Successfully ${operation === "$add" ? "attached" : "detached"} ${selectedFiles.length} file(s)`,
        );
        setSelectedFiles([]);
        reFetch();
        onAttachDetachComplete?.();
        onOpenChange?.(false);
      } catch (error_) {
        toast.error(
          `Failed to ${operation === "$add" ? "attach" : "detach"} files: ${(error_ as Error).message}`,
        );
      } finally {
        setIsMutating(false);
      }
    },
    [
      isEditMode,
      selectedFiles,
      schemaName,
      fieldName,
      pkValue,
      fastschema,
      reFetch,
      onAttachDetachComplete,
      onOpenChange,
      updateRecord,
    ],
  );

  const handleAttach = useCallback(
    () => handleAttachDetach("$add"),
    [handleAttachDetach],
  );
  const handleDetach = useCallback(
    () => handleAttachDetach("$clear"),
    [handleAttachDetach],
  );

  // Select click handler (create mode)
  const handleSelectClick = useCallback(() => {
    if (selectedFiles.length === 0) {
      return;
    }
    onFileSelect?.(
      selectionMode === "single" ? selectedFiles[0] : selectedFiles,
    );
    onOpenChange?.(false);
  }, [selectedFiles, selectionMode, onFileSelect, onOpenChange]);

  return {
    // Mode
    isEditMode,
    activeTab,

    // Data
    files: (result?.items ?? []) as FsFile[],
    total: result?.total ?? 0,
    error,

    // Loading states
    isLoading,
    isFetching,
    isMutating,

    // Selection
    selectedFiles,
    selectedFile,

    // Pagination
    page,
    setPage,
    totalPages: result?.last_page ?? 1,
    currentPage: result?.current_page ?? 1,

    // Search
    search,
    setSearch: handleSearchChange,

    // Sort
    sort,
    setSort: handleSortChange,

    // View mode
    viewMode,
    setViewMode,

    // File type filter
    fileTypeFilter,
    setFileTypeFilter: handleFileTypeFilterChange,

    // Actions
    reFetch,
    handleFileClick,
    handleTabChange,
    handleAttach,
    handleDetach,
    handleSelectClick,
    handleUpload,
    handleDelete,
    deleteDialog,
  };
}
