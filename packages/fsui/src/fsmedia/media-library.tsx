import { FILE_COLUMNS, createFileTypeFilter } from "fastschema";
import { useContentList } from "fastschema/react";
import { useState, useMemo, useCallback, useEffect, useRef } from "react";

import { AddUrlDialog } from "./add-url-dialog";
import { FileDeleteDialog } from "./file-delete-dialog";
import { FileDetails } from "./file-details";
import { FileToolbar } from "./file-toolbar";
import { FileUpload } from "./file-upload";
import { useFileOperations } from "./hooks/use-file-operations";
import { MediaFiles } from "./media-files";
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
  // The details describe one file; with several selected there is none to show.
  const selectedFile = selectedFiles.length === 1 ? selectedFiles[0] : null;
  const combinedFilter: Filter | undefined = useMemo(() => {
    const filters = [
      filter,
      createFileTypeFilter(fileTypeFilter),
      search ? { name: { $like: `%${search}%` } } : undefined,
    ].filter((f): f is Filter => f !== undefined);
    return filters.length > 1 ? { $and: filters } : filters[0];
  }, [fileTypeFilter, filter, search]);

  const { result, isLoading, isFetching, error, reFetch } =
    useContentList<FsFile>({
      schemaName: "file",
      select: FILE_COLUMNS,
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

  // An upload ends long after it started; it must add to the selection of now.
  const latestSelection = useRef(selectedFiles);
  useEffect(() => {
    latestSelection.current = selectedFiles;
  }, [selectedFiles]);

  const updateSelectedFiles = useCallback(
    (next: FsFile[] | ((prev: FsFile[]) => FsFile[])) => {
      const files =
        typeof next === "function" ? next(latestSelection.current) : next;
      setInternalSelectedFiles(files);
      onSelectedFilesChange?.(files);
    },
    [onSelectedFilesChange],
  );

  const { handleUpload, handleDelete, handleRegisterURL, deleteDialog } =
    useFileOperations({
      selectionMode,
      setSelectedFiles: updateSelectedFiles,
      onRefetch: reFetch,
    });

  const handleFileSelect = useCallback(
    (file: FsFile) => {
      if (selectionMode === "single") {
        updateSelectedFiles([file]);
        onFileSelect?.(file);
        return;
      }
      const isSelected = selectedFiles.some((f) => f.id === file.id);
      const newSelection = isSelected
        ? selectedFiles.filter((f) => f.id !== file.id)
        : [...selectedFiles, file];
      updateSelectedFiles(newSelection);
      onFileSelect?.(newSelection);
    },
    [onFileSelect, selectionMode, selectedFiles, updateSelectedFiles],
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      onPaginationChange?.(newPage, limit);
    },
    [limit, onPaginationChange],
  );

  // The current page can disappear, for example when its last files are deleted.
  const lastPage = result ? Math.max(result.last_page, 1) : undefined;
  useEffect(() => {
    if (lastPage !== undefined && page > lastPage) handlePageChange(lastPage);
  }, [handlePageChange, lastPage, page]);

  // A narrower list can have fewer pages than the current one.
  const fromFirstPage =
    <T,>(apply: (value: T) => void) =>
    (value: T) => {
      apply(value);
      if (page !== 1) handlePageChange(1);
    };

  const totalPages = result?.last_page ?? 1;
  const currentPage = result?.current_page ?? 1;

  const toolbar = (
    <FileToolbar
      search={search}
      onSearchChange={fromFirstPage(setSearch)}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      fileTypeFilter={fileTypeFilter}
      onFileTypeFilterChange={fromFirstPage(setFileTypeFilter)}
      onAddURLClick={() => setUrlDialogOpen(true)}
      sort={sort}
      onSortChange={fromFirstPage(setSort)}
    />
  );

  const urlDialog = (
    <AddUrlDialog
      open={urlDialogOpen}
      onOpenChange={setUrlDialogOpen}
      onSubmit={handleRegisterURL}
    />
  );

  const files = (
    <MediaFiles
      files={result?.items ?? []}
      viewMode={viewMode}
      selectionMode={selectionMode}
      selectedFiles={selectedFiles}
      isLoading={isLoading}
      isFetching={isFetching}
      error={error}
      onFileSelect={handleFileSelect}
      onFileDelete={handleDelete}
    />
  );

  if (mode === "modal") {
    return (
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1fr_350px]">
        <div className="flex flex-col overflow-hidden lg:border-r">
          <div className="relative flex-1 overflow-y-auto p-4">{files}</div>
        </div>

        <FileDeleteDialog {...deleteDialog} />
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
      <FileDeleteDialog {...deleteDialog} />
      <div className="p-4">{toolbar}</div>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1fr_350px]">
        <div className="flex flex-col overflow-hidden lg:border-r">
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
          <div className="relative flex-1 overflow-y-auto p-4">{files}</div>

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
        {showDetailsSidebar && (
          <aside className="border-t lg:border-t-0">
            <FileDetails
              file={selectedFile}
              onDelete={handleDelete}
              emptyText={
                selectedFiles.length > 1
                  ? `${selectedFiles.length} files selected`
                  : undefined
              }
            />
          </aside>
        )}
      </div>
    </div>
  );
}
