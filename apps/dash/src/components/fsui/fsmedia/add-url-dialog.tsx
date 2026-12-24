import { useState } from "react";

import { useReturnFocus } from "@/components/fsui/fscommon/use-return-focus";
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

import type { RegisterURLInput } from "./hooks/use-file-operations";

export interface AddUrlDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: RegisterURLInput) => Promise<boolean>;
}

const isAbsoluteURL = (value: string) => /^https?:\/\//i.test(value.trim());

export function AddUrlDialog({
  open,
  onOpenChange,
  onSubmit,
}: AddUrlDialogProps) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const returnFocus = useReturnFocus(open);

  const reset = () => {
    setUrl("");
    setName("");
    setSubmitting(false);
  };

  const handleSubmit = async () => {
    if (!isAbsoluteURL(url)) {
      return;
    }
    setSubmitting(true);
    const ok = await onSubmit({
      url: url.trim(),
      name: name.trim() || undefined,
    });
    setSubmitting(false);
    if (ok) {
      reset();
      onOpenChange(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          reset();
        }
        onOpenChange(next);
      }}
    >
      <DialogContent onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>Add file from URL</DialogTitle>
          <DialogDescription>
            Register an externally hosted file by its absolute URL. The file is
            not downloaded; the URL is stored and served as-is.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="add-url-input">URL</Label>
            <Input
              id="add-url-input"
              placeholder="https://example.com/image.png"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="add-url-name">Name (optional)</Label>
            <Input
              id="add-url-name"
              placeholder="Defaults to the file name in the URL"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !isAbsoluteURL(url)}
          >
            Add file
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
