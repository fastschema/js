import { PencilIcon } from "lucide-react";
import { Fragment, useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import type { Editor } from "@tiptap/react";

interface ImageAttributes {
  src: string;
  alt: string;
  title: string;
}

export const ImageEditInfo = ({
  editor,
  getPos,
}: {
  editor: Editor;
  getPos: () => number | undefined;
}) => {
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [imageAttrs, setImageAttrs] = useState<ImageAttributes>({
    src: "",
    alt: "",
    title: "",
  });

  const handleEditOpen = useCallback(() => {
    setShowEditDialog(true);
  }, []);

  const handleEditSave = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      e.stopPropagation();

      const pos = getPos();
      if (pos === undefined) {
        setShowEditDialog(false);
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
              src: imageAttrs.src,
              alt: imageAttrs.alt,
              title: imageAttrs.title,
            });
            return true;
          })
          .run();
      }

      setShowEditDialog(false);
    },
    [editor, imageAttrs, getPos],
  );

  return (
    <Fragment>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="text-muted-foreground hover:text-foreground relative flex h-7 w-7 flex-row rounded-none bg-transparent p-0 hover:bg-transparent"
            onClick={handleEditOpen}
          >
            <PencilIcon className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Edit image</TooltipContent>
      </Tooltip>

      {/* Edit Image Dialog */}
      <Dialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit image</DialogTitle>
            <DialogDescription className="sr-only">
              Update the image source, alt text, and title
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleEditSave}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="image-src">Image URL</Label>
              <Input
                id="image-src"
                type="url"
                placeholder="https://example.com/image.jpg"
                value={imageAttrs.src}
                onChange={(e) =>
                  setImageAttrs((prev) => ({ ...prev, src: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="image-alt">Alt text</Label>
              <Input
                id="image-alt"
                type="text"
                placeholder="Image description"
                value={imageAttrs.alt}
                onChange={(e) =>
                  setImageAttrs((prev) => ({ ...prev, alt: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="image-title">Title</Label>
              <Input
                id="image-title"
                type="text"
                placeholder="Image title (tooltip)"
                value={imageAttrs.title}
                onChange={(e) =>
                  setImageAttrs((prev) => ({ ...prev, title: e.target.value }))
                }
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEditDialog(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Fragment>
  );
};
