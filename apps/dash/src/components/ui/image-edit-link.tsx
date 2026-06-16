import { ExternalLinkIcon, Link2Icon } from "lucide-react";
import { Fragment, useCallback, useMemo, useState } from "react";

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
import { cn } from "@/components/ui/utils";

import type { Editor } from "@tiptap/react";

export const ImageEditLink = ({
  editor,
  getPos,
}: {
  editor: Editor;
  getPos: () => number | undefined;
}) => {
  const [linkUrl, setLinkUrl] = useState("");
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const hasLink = useMemo(() => {
    const pos = getPos();
    if (pos === undefined) return false;
    const resolvedPos = editor.state.doc.resolve(pos);
    const marks = resolvedPos.nodeAfter?.marks || [];
    return marks.some((mark) => mark.type.name === "link");
  }, [editor, getPos]);

  const handleLinkOpen = useCallback(() => {
    const pos = getPos();
    if (pos !== undefined) {
      const resolvedPos = editor.state.doc.resolve(pos);
      const marks = resolvedPos.nodeAfter?.marks || [];
      const linkMark = marks.find((mark) => mark.type.name === "link");
      setLinkUrl(linkMark?.attrs.href || "");
      setShowLinkDialog(true);
    }
  }, [editor, getPos]);

  const handleLinkSave = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      e.stopPropagation();

      const pos = getPos();
      if (pos === undefined) {
        setShowLinkDialog(false);
        return;
      }

      // Select the image node first
      editor.chain().focus().setNodeSelection(pos).run();

      if (linkUrl) {
        editor
          .chain()
          .focus()
          .setLink({ href: linkUrl, target: "_blank" })
          .run();
      } else {
        editor.chain().focus().unsetLink().run();
      }

      setShowLinkDialog(false);
    },
    [editor, linkUrl, getPos],
  );

  return (
    <Fragment>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className={cn(
              "text-muted-foreground hover:text-foreground relative flex h-7 w-7 flex-row rounded-none bg-transparent p-0 hover:bg-transparent",
              hasLink && "text-primary",
            )}
            onClick={handleLinkOpen}
          >
            <Link2Icon className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {hasLink ? "Edit link" : "Add link"}
        </TooltipContent>
      </Tooltip>

      {/* Add/Edit Link Dialog */}
      <Dialog
        open={showLinkDialog}
        onOpenChange={setShowLinkDialog}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{hasLink ? "Edit link" : "Add link"}</DialogTitle>
            <DialogDescription className="sr-only">
              Add or update a link on the image
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleLinkSave}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="image-link">Link URL</Label>
              <div className="flex items-center gap-2">
                <ExternalLinkIcon className="text-muted-foreground size-4" />
                <Input
                  id="image-link"
                  type="url"
                  placeholder="https://example.com"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="flex-1"
                />
              </div>
              <p className="text-muted-foreground text-xs">
                Leave empty to remove the link
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowLinkDialog(false)}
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
