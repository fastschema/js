import { createLazyRoute } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { Trash2 } from "lucide-react";
import {
  parseAsInteger,
  parseAsJson,
  useQueryState,
  useQueryStates,
} from "nuqs";
import { useState, useCallback } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { MediaLibrary } from "@/components/fsui/fsmedia";

import type { Filter, FsFile } from "fastschema";

const paginationParsers = {
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(20),
};
const paginationUrlKeys = {
  page: "page",
  limit: "limit",
};

export function usePaginationSearchParams() {
  return useQueryStates(paginationParsers, {
    urlKeys: paginationUrlKeys,
    history: "push",
  });
}

export function useFilterSearchParam() {
  return useQueryState(
    "filter",
    parseAsJson<Filter>((value) => value as Filter).withDefault(
      undefined as unknown as Filter,
    ),
  );
}

const listFilesRouteId = "/privateRoute/files/" as const;

export const FilesListPage = () => {
  const { fastschema } = useFastSchema();
  const [pagination, setPagination] = usePaginationSearchParams();
  const [filter] = useFilterSearchParam();
  const [selectedFiles, setSelectedFiles] = useState<FsFile[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [refetchTrigger, setRefetchTrigger] = useState(0);

  useSetPageInfo({
    title: `Files List`,
    breadcrumbs: [{ title: "Files", href: "/files" }],
  });

  const handleFileSelect = (_file: FsFile | FsFile[]) => {
    // const files = Array.isArray(file) ? file : [file];
  };

  const handleSelectedFilesChange = useCallback((files: FsFile[]) => {
    setSelectedFiles(files);
  }, []);

  const handleBulkDelete = useCallback(async () => {
    if (selectedFiles.length === 0) return;

    const fileNames = selectedFiles.map((f) => f.name).join(", ");
    if (
      // eslint-disable-next-line no-alert
      !confirm(
        `Are you sure you want to delete ${selectedFiles.length} file(s)?\n\n${fileNames}`,
      )
    ) {
      return;
    }

    setIsDeleting(true);
    const filesToDelete = [...selectedFiles];

    try {
      // Delete all files in parallel
      const deletePromises: Promise<unknown>[] = [];
      for (const file of filesToDelete) {
        if (file.id !== undefined) {
          const fileId = file.id as number;

          deletePromises.push(
            fastschema.schema("file")?.delete(fileId) ?? Promise.resolve(),
          );
        }
      }
      await Promise.all(deletePromises);

      toast.success(`Successfully deleted ${filesToDelete.length} file(s)`);
      setSelectedFiles([]);
      // Trigger refetch by incrementing trigger
      setRefetchTrigger((prev) => prev + 1);
    } catch (error) {
      toast.error(`Delete failed: ${(error as Error).message}`);
    } finally {
      setIsDeleting(false);
    }
  }, [selectedFiles, fastschema]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight">
            Media Library
          </h2>
          <p className="text-muted-foreground">
            Manage your media files here.
            {selectedFiles.length > 0 && (
              <span className="ml-2 font-medium">
                ({selectedFiles.length} selected)
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedFiles.length > 0 && (
            <Button
              onClick={handleBulkDelete}
              variant="destructive"
              disabled={isDeleting}
              size="sm"
            >
              <Trash2 className="size-4" />
              Delete {selectedFiles.length} File
              {selectedFiles.length > 1 ? "s" : ""}
            </Button>
          )}
        </div>
      </div>

      <div
        className="flex flex-1 flex-col overflow-hidden rounded-lg border"
        style={{ height: "calc(100vh - 280px)", minHeight: "600px" }}
      >
        <MediaLibrary
          key={refetchTrigger}
          page={pagination.page}
          limit={pagination.limit}
          filter={filter ?? undefined}
          onPaginationChange={(page, limit) => {
            setPagination({ page, limit });
          }}
          onFileSelect={handleFileSelect}
          onSelectedFilesChange={handleSelectedFilesChange}
          onBulkDelete={handleBulkDelete}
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
