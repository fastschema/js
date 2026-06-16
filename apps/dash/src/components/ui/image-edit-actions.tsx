import { TrashIcon } from "lucide-react";
import * as React from "react";
import { useCallback } from "react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/components/ui/utils";

import { ImageEditInfo } from "./image-edit-info";
import { ImageEditLink } from "./image-edit-link";
import { ImageEditReplace } from "./image-edit-replace";

import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { Editor } from "@tiptap/react";

interface ImageEditActionsProps {
  editor: Editor;
  node: ProseMirrorNode;
  getPos: () => number | undefined;
  className?: string;
}

export const ImageEditActions: React.FC<ImageEditActionsProps> = ({
  editor,
  getPos,
  className,
}) => {
  const handleDelete = useCallback(() => {
    const pos = getPos();
    if (pos !== undefined) {
      editor.chain().focus().setNodeSelection(pos).deleteSelection().run();
    }
  }, [editor, getPos]);

  return (
    <React.Fragment>
      <div
        className={cn(
          "absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-row rounded px-0.5 opacity-0 group-hover/node-image-wrapper:opacity-100",
          "border-[0.5px] bg-[var(--mt-bg-secondary)] [backdrop-filter:saturate(1.8)_blur(20px)]",
          className,
        )}
      >
        <ImageEditInfo
          editor={editor}
          getPos={getPos}
        />

        <ImageEditLink
          editor={editor}
          getPos={getPos}
        />

        <ImageEditReplace
          editor={editor}
          getPos={getPos}
        />

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive relative flex h-7 w-7 flex-row rounded-none bg-transparent p-0"
              onClick={handleDelete}
            >
              <TrashIcon className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Delete image</TooltipContent>
        </Tooltip>
      </div>
    </React.Fragment>
  );
};
