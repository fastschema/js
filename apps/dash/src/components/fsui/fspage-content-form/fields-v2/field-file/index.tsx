import {
  FILE_COLUMNS,
  getFileTypeLabel,
  type FileTypeFilter,
  type FsFile,
  type PKType,
} from "fastschema";
import { useFastSchema, useContentList } from "fastschema/react";
import { ImageIcon, Upload } from "lucide-react";
import { useCallback, useState, useMemo } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { Loading } from "@/components/fsui/fscommon";
import { FilePickerModal } from "@/components/fsui/fsmedia";

import { useContentEditContext, useContentEditPKValue } from "../../context";
import { buttonControlProps, SAVED_AT_ONCE } from "../control-props";
import { FieldWrapper } from "../field-wrapper";

import { FilePreview } from "./preview";

import type { BaseFieldProps } from "../../types";

const PREVIEW_LIMIT = 5;

export const FieldFile = ({
  fieldDef,
  fieldApi,
  rendererOptions,
}: BaseFieldProps) => {
  const { fastschema } = useFastSchema();
  const { schemaDef, onVersion } = useContentEditContext();
  const [modalOpen, setModalOpen] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const pkValue = useContentEditPKValue();
  const isEditMode = Boolean(pkValue);
  const isMultiple = fieldDef.multiple ?? false;
  const allowedFileType = (rendererOptions?.type as FileTypeFilter) ?? "all";
  // "dropzone" renders a large click-to-upload area instead of the default
  // button (opt-in via rendererOptions.variant); upload logic is unchanged.
  const variant =
    (rendererOptions?.variant as "button" | "dropzone" | undefined) ?? "button";
  const backRef = fastschema.getBackRefField(schemaDef.name, fieldDef);
  const attachedFilesQuery = useContentList<FsFile>({
    schemaName: "file",
    select: FILE_COLUMNS,
    limit: PREVIEW_LIMIT,
    filter: backRef?.name ? { [backRef.name]: { $eq: pkValue } } : undefined,
    dummy: !isEditMode || !backRef,
  });

  const getFormFiles = useCallback((): FsFile[] => {
    const value = fieldApi.state.value as FsFile | FsFile[] | null;
    return value ? (Array.isArray(value) ? value : [value]) : [];
  }, [fieldApi.state.value]);

  const selectedFiles = useMemo(() => {
    return isEditMode && attachedFilesQuery.result?.items
      ? attachedFilesQuery.result.items
      : getFormFiles();
  }, [isEditMode, attachedFilesQuery.result?.items, getFormFiles]);

  const displayFiles = useMemo(() => {
    return selectedFiles.slice(0, PREVIEW_LIMIT);
  }, [selectedFiles]);

  const totalFiles = isEditMode
    ? (attachedFilesQuery.result?.total ?? 0)
    : selectedFiles.length;

  const handleFileSelect = useCallback(
    (file: FsFile | FsFile[]) => {
      if (isMultiple) {
        const files = Array.isArray(file) ? file : [file];
        const merged = [...getFormFiles()];
        for (const f of files) {
          if (!merged.some((m) => m.id === f.id)) {
            merged.push(f);
          }
        }
        fieldApi.handleChange(merged);
      } else {
        const singleFile = Array.isArray(file) ? file[0] : file;
        fieldApi.handleChange(singleFile);
      }
    },
    [isMultiple, getFormFiles, fieldApi],
  );

  const handleRemove = useCallback(
    async (file: FsFile) => {
      if (isEditMode) {
        const update = async (operation: "$add" | "$clear") => {
          await fastschema
            .schema(schemaDef.name)
            ?.update(
              pkValue as PKType,
              { [fieldDef.name]: { [operation]: [{ id: file.id }] } },
              { onVersion },
            );
          attachedFilesQuery.reFetch();
        };
        const undo = () =>
          update("$add").then(
            () => toast.success("File attached"),
            (error: Error) =>
              toast.error(`Failed to attach file: ${error.message}`),
          );

        setIsRemoving(true);
        try {
          await update("$clear");
          toast.success("File detached", {
            action: { label: "Undo", onClick: () => void undo() },
          });
        } catch (error_) {
          toast.error(`Failed to detach file: ${(error_ as Error).message}`);
        } finally {
          setIsRemoving(false);
        }
      } else {
        if (isMultiple) {
          const current = getFormFiles();
          const filtered = current.filter((f) => f.id !== file.id);
          fieldApi.handleChange(filtered.length > 0 ? filtered : null);
        } else {
          fieldApi.handleChange(null);
        }
      }
    },
    [
      isEditMode,
      isMultiple,
      getFormFiles,
      fieldApi,
      fastschema,
      schemaDef.name,
      pkValue,
      onVersion,
      fieldDef.name,
      attachedFilesQuery,
    ],
  );

  const description = isEditMode ? SAVED_AT_ONCE : undefined;
  const control = buttonControlProps({ fieldDef, fieldApi }, description);
  const isLoadingFiles = isEditMode && attachedFilesQuery.isLoading;

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
      hideLabel
      description={description}
    >
      <FieldLabel asChild>
        <span className="flex items-center gap-1">
          {fieldDef.label}
          {!fieldDef.optional && <span className="text-destructive">*</span>}
          {isMultiple && totalFiles > 0 && (
            <span className="text-muted-foreground text-xs font-normal">
              ({totalFiles} file{totalFiles === 1 ? "" : "s"})
            </span>
          )}
          <span className="text-muted-foreground text-xs font-normal">
            {[
              isMultiple ? "Multiple files allowed" : "Single file only",
              allowedFileType === "all"
                ? null
                : getFileTypeLabel(allowedFileType),
            ]
              .filter(Boolean)
              .join(" - ")}
          </span>
        </span>
      </FieldLabel>
      <div className="flex flex-col gap-3">
        {!displayFiles?.length &&
          (variant === "dropzone" ? (
            <button
              {...control}
              type="button"
              onClick={() => setModalOpen(true)}
              disabled={isLoadingFiles}
              className="border-border bg-muted/20 hover:border-primary hover:bg-primary/5 group flex h-48 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition-all disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="bg-primary/10 mb-3 flex size-12 items-center justify-center rounded-full transition-transform group-hover:scale-110">
                <Upload className="text-primary size-5" />
              </span>
              <span className="text-sm font-medium">
                Click to upload {isMultiple ? "files" : "a file"}
              </span>
              {allowedFileType !== "all" && (
                <span className="text-muted-foreground mt-1 text-xs">
                  {getFileTypeLabel(allowedFileType)}
                </span>
              )}
            </button>
          ) : (
            <Button
              {...control}
              type="button"
              variant="outline"
              onClick={() => setModalOpen(true)}
              className="w-fit"
              disabled={isLoadingFiles}
              size="sm"
            >
              <ImageIcon className="h-4 w-4" />
              {totalFiles > 0 ? "Change" : "Select"}{" "}
              {isMultiple ? "Files" : "File"}
            </Button>
          ))}

        {isLoadingFiles ? (
          <div className="relative min-h-24">
            <Loading size="small" />
          </div>
        ) : (
          displayFiles.length > 0 && (
            <div
              className={cn(
                "grid flex-wrap items-center gap-3",
                displayFiles.length === 1
                  ? "grid-cols-1"
                  : displayFiles.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-3",
              )}
            >
              {displayFiles.map((file) => (
                <FilePreview
                  key={file.id}
                  file={file}
                  onRemove={handleRemove}
                  isRemoving={isRemoving}
                  trigger={
                    !isMultiple && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setModalOpen(true)}
                        >
                          Change
                        </Button>
                      </div>
                    )
                  }
                />
              ))}
              {isMultiple && (
                <button
                  type="button"
                  className="bg-muted text-muted-foreground ring-primary/90 flex h-24 w-24 items-center justify-center rounded text-sm font-medium transition-shadow hover:ring-3"
                  onClick={() => setModalOpen(true)}
                >
                  Library
                </button>
              )}
            </div>
          )
        )}

        {modalOpen && (
          <FilePickerModal
            open={modalOpen}
            onOpenChange={setModalOpen}
            onFileSelect={isEditMode ? undefined : handleFileSelect}
            selectionMode={isMultiple ? "multiple" : "single"}
            allowedFileType={allowedFileType}
            // Edit mode props
            schemaName={isEditMode ? schemaDef.name : undefined}
            pkValue={isEditMode ? pkValue : undefined}
            fieldName={isEditMode ? fieldDef.name : undefined}
            backRefFieldName={isEditMode ? backRef?.name : undefined}
            onAttachDetachComplete={
              isEditMode ? () => attachedFilesQuery.reFetch() : undefined
            }
            onVersion={onVersion}
          />
        )}
      </div>
    </FieldWrapper>
  );
};
