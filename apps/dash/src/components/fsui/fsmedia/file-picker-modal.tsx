
import { PinIcon, PinOffIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertError, Loading } from "@/components/fsui/fscommon";

import { FsDialog } from "../fscommon/dialog";

import { FileDetails } from "./file-details";
import { FileGrid } from "./file-grid";
import { FileList as FileListView } from "./file-list";
import { FileToolbar } from "./file-toolbar";
import { FileUpload } from "./file-upload";
import { useFilePickerTab } from "./hooks/use-file-picker-tab";
import { Pagination } from "./pagination";

import type { FsFile, PKType, FileTypeFilter } from "fastschema";

export interface FilePickerModalProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onFileSelect?: (file: FsFile | FsFile[]) => void;
  selectionMode?: "single" | "multiple";
  allowedFileType?: FileTypeFilter;
  schemaName?: string;
  pkValue?: PKType;
  fieldName?: string;
  backRefFieldName?: string;
  onAttachDetachComplete?: () => void;
}

export function FilePickerModal({
  open,
  onOpenChange,
  onFileSelect,
  selectionMode = "single",
  allowedFileType,
  schemaName,
  pkValue,
  fieldName,
  backRefFieldName,
  onAttachDetachComplete,
}: FilePickerModalProps) {
  const tab = useFilePickerTab({
    open,
    selectionMode,
    allowedFileType,
    schemaName,
    pkValue,
    fieldName,
    backRefFieldName,
    onFileSelect,
    onOpenChange,
    onAttachDetachComplete,
  });

  if (tab.error) {
    return (
      <FsDialog
        open={open}
        onOpenChange={onOpenChange}
        title="File Picker"
      >
        <AlertError error={tab.error} />
      </FsDialog>
    );
  }

  const renderPagination = () => (
    <Pagination
      currentPage={tab.currentPage}
      totalPages={tab.totalPages}
      onPageChange={tab.setPage}
    />
  );

  const renderActions = () => {
    if (tab.isEditMode) {
      const isAttached = tab.activeTab === "attached";
      const Icon = isAttached ? PinOffIcon : PinIcon;
      const label = isAttached ? "Detach" : "Attach";
      const handler = isAttached ? tab.handleDetach : tab.handleAttach;
      return (
        <Button
          size="sm"
          variant={isAttached ? "outline" : "default"}
          className="gap-2"
          onClick={handler}
          disabled={tab.selectedFiles.length === 0 || tab.isMutating}
        >
          <Icon className="size-4" /> {label} ({tab.selectedFiles.length})
        </Button>
      );
    }
    if (tab.selectedFiles.length > 0) {
      return (
        <Button
          onClick={tab.handleSelectClick}
          size="sm"
        >
          Select {tab.selectedFiles.length} File
          {tab.selectedFiles.length > 1 ? "s" : ""}
        </Button>
      );
    }
    return null;
  };

  return (
    <FsDialog
      open={open}
      onOpenChange={onOpenChange}
      hideCloseButton={true}
      contentClassName="h-[90vh] md:h-[90vh] md:max-h-[90vh] lg:h-[90vh] max-h-[90vh] sm:max-w-[90vw] lg:max-w-[1400px]"
      title={
        <div className="flex w-full items-center gap-4">
          {tab.isEditMode && (
            <Tabs
              value={tab.activeTab}
              onValueChange={tab.handleTabChange}
            >
              <TabsList>
                <TabsTrigger value="attached">Attached</TabsTrigger>
                <TabsTrigger value="available">Available</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          <div className="flex-1">
            <FileToolbar
              search={tab.search}
              onSearchChange={tab.setSearch}
              viewMode={tab.viewMode}
              onViewModeChange={tab.setViewMode}
              fileTypeFilter={tab.fileTypeFilter}
              onFileTypeFilterChange={tab.setFileTypeFilter}
              sort={tab.sort}
              onSortChange={tab.setSort}
            />
          </div>
        </div>
      }
      actions={{ left: renderPagination(), right: renderActions() }}
    >
      <div className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[90vw] lg:max-w-[1400px]">
        <div
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
          style={{ height: "80vh", maxHeight: "80vh" }}
        >
          <div className="flex min-h-0 flex-1 overflow-hidden">
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden border-r">
              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {tab.isLoading ? (
                  <Loading />
                ) : tab.viewMode === "grid" ? (
                  <FileGrid
                    files={tab.files}
                    selectedFileId={tab.selectedFile?.id}
                    selectedFileIds={
                      selectionMode === "multiple"
                        ? tab.selectedFiles.map((f) => f.id as number)
                        : undefined
                    }
                    onFileSelect={tab.handleFileClick}
                    isLoading={false}
                    selectionMode={selectionMode}
                  />
                ) : (
                  <FileListView
                    files={tab.files}
                    selectedFileId={tab.selectedFile?.id}
                    onFileSelect={tab.handleFileClick}
                    onFileDelete={tab.handleDelete}
                    isLoading={false}
                  />
                )}
              </div>
            </div>
            <aside className="flex w-[350px] flex-shrink-0 flex-col overflow-hidden border-l">
              <FileDetails
                file={tab.selectedFile}
                onDelete={tab.handleDelete}
                onSelect={tab.handleFileClick}
                showSelectButton={!!tab.selectedFile && !tab.isEditMode}
                uploadComponent={
                  tab.activeTab === "available" ? (
                    <FileUpload
                      onUpload={tab.handleUpload}
                      className="h-32"
                      multiple
                    />
                  ) : undefined
                }
              />
            </aside>
          </div>
        </div>
      </div>
    </FsDialog>
  );
}
