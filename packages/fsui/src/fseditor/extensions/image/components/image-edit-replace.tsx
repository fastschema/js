import { isPrivateFile } from "fastschema";
import { ImageIcon } from "lucide-react";
import { Fragment, useCallback, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { FilePickerModal } from "@/components/fsui/fsmedia";
import { PRIVATE_IN_TEXT } from "@/components/fsui/fsmedia/file-utils";

import type { Editor } from "@tiptap/react";
import type { FsFile } from "fastschema";

export const ImageEditReplace = ({
  editor,
  getPos,
}: {
  editor: Editor;
  getPos: () => number | undefined;
}) => {
  const [filePickerOpen, setFilePickerOpen] = useState(false);
  const handleReplaceOpen = useCallback(() => {
    setFilePickerOpen(true);
  }, []);

  const handleFileSelect = useCallback(
    (file: FsFile | FsFile[]) => {
      const selectedFile = Array.isArray(file) ? file[0] : file;
      if (!selectedFile || !selectedFile.type?.startsWith("image/")) {
        setFilePickerOpen(false);
        return;
      }

      if (isPrivateFile(selectedFile)) {
        toast.error(PRIVATE_IN_TEXT);
        return;
      }

      const pos = getPos();
      if (pos === undefined) {
        setFilePickerOpen(false);
        return;
      }

      const currentNode = editor.state.doc.nodeAt(pos);
      if (currentNode && currentNode.type.name === "image") {
        editor
          .chain()
          .focus()
          .command(({ tr }) => {
            tr.setNodeMarkup(pos, undefined, {
              ...currentNode.attrs,
              src: selectedFile.url,
            });
            return true;
          })
          .run();
      }

      setFilePickerOpen(false);
    },
    [editor, getPos],
  );

  return (
    <Fragment>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="text-muted-foreground hover:text-foreground relative flex h-7 w-7 flex-row rounded-none bg-transparent p-0 hover:bg-transparent"
            onClick={handleReplaceOpen}
          >
            <ImageIcon className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Replace image</TooltipContent>
      </Tooltip>

      {/* File Picker Modal */}
      <FilePickerModal
        open={filePickerOpen}
        onOpenChange={setFilePickerOpen}
        onFileSelect={handleFileSelect}
        selectionMode="single"
        allowedFileType="image"
        publicOnly
      />
    </Fragment>
  );
};
