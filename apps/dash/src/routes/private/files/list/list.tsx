import { createLazyRoute } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState, useCallback } from "react";

import { PageHeaderMeta, useSetPageInfo } from "@/components/fsui/fslayout";
import {
  FileDeleteDialog,
  MediaLibrary,
  useFileOperations,
} from "@/components/fsui/fsmedia";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useFilterSearchParam,
  usePaginationSearchParams,
} from "@/hooks/use-list-search-params";

import type { FsFile } from "fastschema";

// Media uses a larger page size than the record lists.
const FILES_PAGE_SIZE = 20;

const listFilesRouteId = "/privateRoute/files/" as const;

export const FilesListPage = () => {
  const [pagination, setPagination] =
    usePaginationSearchParams(FILES_PAGE_SIZE);
  const [filter] = useFilterSearchParam();
  const [selectedFiles, setSelectedFiles] = useState<FsFile[]>([]);
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [totalFiles, setTotalFiles] = useState<number>();

  const handleFileSelect = (_file: FsFile | FsFile[]) => {
    // const files = Array.isArray(file) ? file : [file];
  };

  const handleSelectedFilesChange = useCallback((files: FsFile[]) => {
    setSelectedFiles(files);
  }, []);

  const { handleDelete, deleteDialog } = useFileOperations({
    setSelectedFiles,
    onRefetch: () => setRefetchTrigger((prev) => prev + 1),
  });

  useSetPageInfo({
    title: "Media Library",
    subtitle: "Manage your media files here.",
    breadcrumbs: [{ title: "Files", href: "/files" }],
    metaItems: (
      <PageHeaderMeta>
        {totalFiles === undefined ? (
          <Skeleton className="h-4 w-16" />
        ) : (
          <span>
            {totalFiles} {totalFiles === 1 ? "file" : "files"}
          </span>
        )}
        {selectedFiles.length > 0 && (
          <span>{selectedFiles.length} selected</span>
        )}
      </PageHeaderMeta>
    ),
    actions: selectedFiles.length > 0 && (
      <Button
        onClick={() => handleDelete(selectedFiles)}
        variant="destructive"
        size="sm"
      >
        <Trash2 className="size-4" />
        Delete {selectedFiles.length} File
        {selectedFiles.length > 1 ? "s" : ""}
      </Button>
    ),
  });

  return (
    <div className="flex flex-col gap-4">
      <FileDeleteDialog {...deleteDialog} />
      <div
        className="flex flex-1 flex-col overflow-hidden rounded-lg border"
        style={{ height: "calc(100vh - 280px)", minHeight: "600px" }}
      >
        <MediaLibrary
          onTotalChange={setTotalFiles}
          key={refetchTrigger}
          page={pagination.page}
          limit={pagination.limit}
          filter={filter ?? undefined}
          onPaginationChange={(page, limit) => {
            setPagination({ page, limit });
          }}
          onFileSelect={handleFileSelect}
          onSelectedFilesChange={handleSelectedFilesChange}
          showDetailsSidebar={true}
          showUploadInSidebar={false}
          showUploadOnTop={true}
          mode="page"
          selectionMode="multiple"
          selectedFiles={selectedFiles}
        />
      </div>
    </div>
  );
};

export const filesListLazyRoute = createLazyRoute(listFilesRouteId)({
  component: FilesListPage,
});
