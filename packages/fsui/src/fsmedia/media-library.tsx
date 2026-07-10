
import { useContentList } from "fastschema/react";
import { Loader2 } from "lucide-react";
import { useState, useMemo, useCallback, useEffect } from "react";

import { AlertError } from "@/components/fsui/fscommon";

import { AddUrlDialog } from "./add-url-dialog";
import { FileDetails } from "./file-details";
import { FileGrid } from "./file-grid";
import { FileList as FileListView } from "./file-list";
import { FileToolbar } from "./file-toolbar";
import { FileUpload } from "./file-upload";
import { useFileOperations } from "./hooks/use-file-operations";
import { Pagination } from "./pagination";

import type {
  FileListViewMode,
  FileTypeFilter,
  Filter,
  FsFile,
} from "fastschema";

export interface MediaLibraryProps {
  page?: number;
  limit?: number;
  filter?: Filter;
  onPaginationChange?: (page: number, limit: number) => void;
  onFileSelect?: (file: FsFile | FsFile[]) => void;
  onSelectedFilesChange?: (files: FsFile[]) => void;
  onBulkDelete?: (files: FsFile[]) => void;
  onRefetch?: () => void;
  showDetailsSidebar?: boolean;
  showUploadInSidebar?: boolean;
  showUploadOnTop?: boolean;
  mode?: "page" | "modal";
  selectionMode?: "single" | "multiple";
  selectedFiles?: FsFile[];
  /** Reports the size of the whole library, so the page header can state it. */
  onTotalChange?: (total: number) => void;
}

const typeMap: Record<FileTypeFilter, string> = {
  all: "",
  image: "image/",
  video: "video/",
  audio: "audio/",
  document: "application/",
};

export function MediaLibrary({
  page = 1,
  limit = 20,
  filter,
  onPaginationChange,
  onFileSelect,
  onSelectedFilesChange,
  showDetailsSidebar = true,
  showUploadInSidebar = true,
  showUploadOnTop = false,
  mode = "page",
  selectionMode = "single",
  selectedFiles: controlledSelectedFiles,
  onTotalChange,
}: MediaLibraryProps) {
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<FileListViewMode>("grid");
  const [fileTypeFilter, setFileTypeFilter] = useState<FileTypeFilter>("all");
  const [sort, setSort] = useState<string>("-id");
  const [urlDialogOpen, setUrlDialogOpen] = useState(false);
  const [internalSelectedFiles, setInternalSelectedFiles] = useState<FsFile[]>(
    [],
  );

  const selectedFiles = controlledSelectedFiles ?? internalSelectedFiles;
  const selectedFile =
    selectionMode === "single" ? selectedFiles[0] || null : null;
  const combinedFilter: Filter | undefined = useMemo(() => {
    const filters: Filter[] = [];

    // Add base filter if provided
    if (filter) {
      filters.push(filter);
    }

    // Add file type filter
    if (fileTypeFilter !== "all") {
      const typePrefix = typeMap[fileTypeFilter];
      filters.push({
        type: {
          $like: `${typePrefix}%`,
        },
      });
    }

    // Add search filter
    if (search) {
      filters.push({
        name: {
          $like: `%${search}%`,
        },
      });
    }

    if (filters.length === 0) {
      return undefined;
    }

    if (filters.length === 1) {
      return filters[0];
    }

    return {
      $and: filters,
    };
  }, [fileTypeFilter, filter, search]);

  const { result, isLoading, isFetching, error, reFetch } =
    useContentList<FsFile>({
      schemaName: "file",
      page,
      limit,
      filter: combinedFilter,
      sort,
    });

  const total = result?.total;
  useEffect(() => {
    if (total !== undefined) {
      onTotalChange?.(total);
    }
  }, [total, onTotalChange]);

  const { handleUpload, handleDelete, handleRegisterURL } = useFileOperations({
    selectionMode,
    selectedFiles,
    setSelectedFiles: setInternalSelectedFiles,
    onRefetch: reFetch,
  });

  const handleFileSelect = useCallback(
    (file: FsFile) => {
      if (selectionMode === "single") {
        const newSelection = [file];
        setInternalSelectedFiles(newSelection);
        onFileSelect?.(file);
        onSelectedFilesChange?.(newSelection);
      } else {
        const isSelected = selectedFiles.some((f) => f.id === file.id);
        let newSelection: FsFile[];
        if (isSelected) {
          newSelection = selectedFiles.filter((f) => f.id !== file.id);
        } else {
          newSelection = [...selectedFiles, file];
        }
        setInternalSelectedFiles(newSelection);
        onFileSelect?.(newSelection);
        onSelectedFilesChange?.(newSelection);
      }
    },
    [onFileSelect, onSelectedFilesChange, selectionMode, selectedFiles],
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      onPaginationChange?.(newPage, limit);
    },
    [limit, onPaginationChange],
  );

  if (error) {
    return <AlertError error={error} />;
  }

  const files = result?.items ?? [];
  const totalPages = result?.last_page ?? 1;
  const currentPage = result?.current_page ?? 1;

  const toolbar = (
    <FileToolbar
      search={search}
      onSearchChange={setSearch}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      fileTypeFilter={fileTypeFilter}
      onFileTypeFilterChange={setFileTypeFilter}
      onAddURLClick={() => setUrlDialogOpen(true)}
      sort={sort}
      onSortChange={setSort}
    />
  );

  const urlDialog = (
    <AddUrlDialog
      open={urlDialogOpen}
      onOpenChange={setUrlDialogOpen}
      onSubmit={handleRegisterURL}
    />
  );

  if (mode === "modal") {
    return (
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1fr_350px]">
        <div className="flex flex-col overflow-hidden border-r">
          <div className="flex-1 overflow-y-auto p-4">
            {isLoading ? (
              <div className="text-muted-foreground flex min-h-[200px] items-center justify-center gap-2">
                <Loader2 className="size-5 animate-spin" />
                <span className="text-sm">Loading...</span>
              </div>
            ) : viewMode === "grid" ? (
              <FileGrid
                files={files}
                selectedFileId={selectedFile?.id}
                onFileSelect={handleFileSelect}
                isLoading={isFetching}
              />
            ) : (
              <FileListView
                files={files}
                selectedFileId={selectedFile?.id}
                onFileSelect={handleFileSelect}
                onFileDelete={handleDelete}
                isLoading={isFetching}
              />
            )}
          </div>
        </div>

        {showDetailsSidebar && (
          <aside className="w-full flex-shrink-0 overflow-hidden border-l">
            <FileDetails
              file={selectedFile}
              onDelete={handleDelete}
              onSelect={onFileSelect ? handleFileSelect : undefined}
              showSelectButton={!!onFileSelect && !!selectedFile}
              uploadComponent={
                showUploadInSidebar ? (
                  <FileUpload
                    onUpload={handleUpload}
                    className="h-32"
                    multiple
                  />
                ) : undefined
              }
            />
          </aside>
        )}
      </div>
    );
  }

  // Page mode - include pagination in the component
  return (
    <div className="flex h-full min-h-0 flex-col">
      {urlDialog}
      <div className="p-4">{toolbar}</div>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1fr_350px]">
        <div className="flex flex-col overflow-hidden border-r">
          {showUploadOnTop && (
            <div className="flex-shrink-0 border-b p-4">
              <div className="flex flex-col gap-4">
                <FileUpload
                  onUpload={handleUpload}
                  className="h-32"
                  multiple
                />
              </div>
            </div>
          )}
          <div className="flex-1 overflow-y-auto p-4">
            {isLoading ? (
              <div className="text-muted-foreground flex min-h-[200px] items-center justify-center gap-2">
                <Loader2 className="size-5 animate-spin" />
                <span className="text-sm">Loading...</span>
              </div>
            ) : viewMode === "grid" ? (
              <FileGrid
                files={files}
                selectedFileId={selectedFile?.id}
                selectedFileIds={
                  selectionMode === "multiple"
                    ? selectedFiles.map((f) => f.id as number).filter(Boolean)
                    : undefined
                }
                onFileSelect={handleFileSelect}
                isLoading={isFetching}
                selectionMode={selectionMode}
              />
            ) : (
              <FileListView
                files={files}
                selectedFileId={selectedFile?.id}
                selectedFileIds={
                  selectionMode === "multiple"
                    ? selectedFiles.map((f) => f.id as number).filter(Boolean)
                    : undefined
                }
                onFileSelect={handleFileSelect}
                onFileDelete={handleDelete}
                isLoading={isFetching}
                selectionMode={selectionMode}
              />
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-background sticky bottom-0 flex flex-shrink-0 justify-center border-t p-4">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
