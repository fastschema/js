import { isPrivateFile } from "fastschema";
import { Trash2, Edit, Check, ExternalLink } from "lucide-react";
import { Fragment } from "react";

import { Time } from "@/components/fsui/fscommon";
import { ButtonCopy } from "@/components/fsui/fscommon/button-copy";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

import { FileImage } from "./file-image";
import { formatFileSize, isImageFile } from "./file-utils";
import { PrivateFileLinks } from "./private-file-links";

import type { FsFile } from "fastschema";

interface FileDetailsProps {
  file: FsFile | null;
  onDelete?: (file: FsFile) => void;
  onEdit?: (file: FsFile) => void;
  onSelect?: (file: FsFile) => void;
  showSelectButton?: boolean;
  emptyText?: string;
  uploadComponent?: React.ReactNode;
  /** Why the file can not be selected. */
  selectError?: string;
}

export function FileDetails({
  file,
  onDelete,
  onEdit,
  onSelect,
  showSelectButton = false,
  emptyText = "Select a file to view details",
  uploadComponent,
  selectError,
}: FileDetailsProps) {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-6 p-4">
          {uploadComponent && (
            <div className="flex flex-col gap-4">{uploadComponent}</div>
          )}

          {file ? (
            <Fragment>
              {isImageFile(file) && file.url && (
                <div className="bg-muted aspect-video w-full overflow-hidden rounded-lg">
                  <FileImage
                    file={file}
                    alt={file.name}
                    className="h-full w-full object-contain"
                    fit="contain"
                  />
                </div>
              )}

              <div className="flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Filename</span>
                  <span className="text-right font-medium break-all">
                    {file.name}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">File Type</span>
                  <span className="text-right font-medium break-all">
                    {file.type || "Unknown"}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Upload Date</span>
                  <span className="font-medium">
                    <Time
                      value={file.created_at}
                      fallback="Unknown"
                    />
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">File Size</span>
                  <span className="font-medium">
                    {formatFileSize(file.size)}
                  </span>
                </div>
                {isPrivateFile(file) && (
                  <Fragment>
                    <Separator />
                    <PrivateFileLinks file={file} />
                  </Fragment>
                )}
                {file.url && !isPrivateFile(file) && (
                  <Fragment>
                    <Separator />
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">URL</span>
                      <span className="flex items-center gap-1">
                        <Button
                          asChild
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7"
                        >
                          <a
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink />
                            Open
                          </a>
                        </Button>
                        <ButtonCopy
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7"
                          content={file.url}
                        >
                          Copy
                        </ButtonCopy>
                      </span>
                    </div>
                  </Fragment>
                )}
              </div>

              {selectError && (
                <p
                  role="alert"
                  className="text-destructive text-sm"
                >
                  {selectError}
                </p>
              )}

              <div className="flex flex-col gap-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  {showSelectButton && onSelect && !selectError && (
                    <Button
                      onClick={() => onSelect(file)}
                      className="w-full"
                      size="sm"
                    >
                      <Check className="size-4" />
                      Select File
                    </Button>
                  )}
                  {onEdit && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(file)}
                      className="w-full"
                    >
                      <Edit className="size-4" />
                      Edit
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => onDelete(file)}
                      className="w-full"
                    >
                      <Trash2 className="size-4" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            </Fragment>
          ) : (
            <div className="text-muted-foreground flex flex-col items-center justify-center py-12 text-center">
              <p>{emptyText}</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
