import { CaretDownIcon, ImageIcon } from "@radix-ui/react-icons";
import { isPrivateFile } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { Link2Icon, UploadIcon } from "lucide-react";
import * as React from "react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { FilePickerModal } from "@/components/fsui/fsmedia/file-picker-modal";
import { PRIVATE_IN_TEXT } from "@/components/fsui/fsmedia/file-utils";

import type { Editor } from "@tiptap/react";
import type { FsFile } from "fastschema";

interface ImageToolbarProps {
  editor: Editor;
}

export const ImageToolbar = ({ editor }: ImageToolbarProps) => {
  const { fastschema } = useFastSchema();
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [filePickerOpen, setFilePickerOpen] = useState(false);
  const [link, setLink] = useState("");

  const handleLinkSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (fastschema.file().isPrivateURL(link)) {
      toast.error(PRIVATE_IN_TEXT);
      return;
    }

    if (link) {
      editor.commands.setImages([{ src: link }]);
      setLink("");
      setLinkDialogOpen(false);
    }
  };

  const handleFileSelect = (file: FsFile | FsFile[]) => {
    const files = Array.isArray(file) ? file : [file];
    if (files.some(isPrivateFile)) {
      toast.error(PRIVATE_IN_TEXT);
      return;
    }

    const imagesToInsert = files
      .filter((f) => f.type?.startsWith("image/"))
      .map((f) => ({ src: f.url ?? "" }));

    if (imagesToInsert.length > 0) {
      editor.commands.setImages(imagesToInsert);
    }
    setFilePickerOpen(false);
  };

  return (
    <React.Fragment>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Toggle
                aria-label="Image"
                className={editor.isActive("image") ? "bg-accent" : ""}
              >
                <ImageIcon className="size-5" />
                <CaretDownIcon className="size-4" />
              </Toggle>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <div className="flex flex-col items-center text-center">Image</div>
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => setLinkDialogOpen(true)}>
            <Link2Icon className="size-4" />
            Add image from link
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setFilePickerOpen(true)}>
            <UploadIcon className="size-4" />
            Upload image
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={linkDialogOpen}
        onOpenChange={setLinkDialogOpen}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add image from link</DialogTitle>
            <DialogDescription className="sr-only">
              Enter an image URL to embed in the editor
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleLinkSubmit}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label htmlFor="image-link">Image URL</Label>
              <div className="flex">
                <Input
                  id="image-link"
                  type="url"
                  required
                  placeholder="https://example.com/image.jpg"
                  value={link}
                  className="grow"
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setLink(e.target.value)
                  }
                />
                <Button
                  type="submit"
                  className="ml-2"
                >
                  Insert
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Mounted only while it is open, because it loads the files at once. */}
      {filePickerOpen && (
        <FilePickerModal
          open
          onOpenChange={setFilePickerOpen}
          onFileSelect={handleFileSelect}
          selectionMode="multiple"
          allowedFileType="image"
          publicOnly
        />
      )}
    </React.Fragment>
  );
};

export default ImageToolbar;
