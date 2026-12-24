import { FileIcon, XIcon } from "lucide-react";

import type { FsFile } from "fastschema";
import type { ReactNode } from "react";

export const FilePreview = ({
  file,
  isRemoving,
  trigger,
  onRemove,
}: {
  file: FsFile;
  isRemoving?: boolean;
  trigger?: ReactNode;
  onRemove: (file: FsFile) => void;
}) => {
  const isImage = file.type?.startsWith("image/");

  return (
    <div className="group ring-primary/90 relative aspect-square max-w-32 overflow-hidden rounded shadow-xl transition-shadow hover:ring-3">
      {isImage && file.url ? (
        <img
          src={file.url}
          alt={file.name}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="bg-muted flex h-full w-full items-center justify-center">
          <FileIcon className="text-muted-foreground h-8 w-8" />
        </div>
      )}
      <button
        type="button"
        onClick={() => onRemove(file)}
        disabled={isRemoving}
        className="bg-secondary/90 text-primary group-hover:bg-secondary group-hover:text-destructive absolute top-1 right-1 z-10 flex h-5 w-5 items-center justify-center rounded-full p-1 shadow-md transition-opacity disabled:opacity-50"
        title="Remove"
        aria-label={`Remove ${file.name}`}
      >
        <XIcon className="size-3" />
      </button>
      <div className="absolute right-0 bottom-0 left-0 truncate bg-black/50 px-1.5 py-0.5 text-xs text-white">
        {file.name}
      </div>
      {trigger}
    </div>
  );
};
