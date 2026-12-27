import { CheckIcon, CopyIcon, TriangleAlertIcon } from "lucide-react";
import { useRef, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import type { ReactNode } from "react";

type CopyState = "none" | "copied" | "failed";

/**
 * The content of a dialog that shows a secret right after its creation, the only
 * time that this is possible.
 */
export const NewSecret = ({
  noun,
  label,
  value,
  description,
  advice,
  onDone,
}: {
  /** What the texts call it, such as "key". */
  noun: string;
  label: string;
  value: string;
  description: ReactNode;
  /** Where to store it, and what to do if it is lost. */
  advice: ReactNode;
  onDone: () => void;
}) => {
  const input = useRef<HTMLInputElement>(null);
  const [copyState, setCopyState] = useState<CopyState>("none");

  const copy = async () => {
    try {
      // Browsers have no clipboard on pages without HTTPS.
      await navigator.clipboard.writeText(value);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
      input.current?.select();
    }
  };

  return (
    <div className="grid min-w-0 gap-4">
      <DialogHeader>
        <DialogTitle>Copy the {noun} now</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <Alert>
        <TriangleAlertIcon />
        <AlertTitle>You cannot see this {noun} again</AlertTitle>
        <AlertDescription>{advice}</AlertDescription>
      </Alert>
      <div className="flex gap-2">
        <Input
          ref={input}
          readOnly
          aria-label={label}
          className="font-mono text-xs"
          value={value}
          onFocus={(event) => event.target.select()}
        />
        <Button
          type="button"
          variant="outline"
          onClick={copy}
        >
          {copyState === "copied" ? <CheckIcon /> : <CopyIcon />}
          {copyState === "copied" ? "Copied" : "Copy"}
        </Button>
      </div>
      <p
        role="status"
        className="text-muted-foreground text-sm empty:hidden"
      >
        {copyState === "failed" &&
          `The browser does not allow copying here. The ${noun} is selected, copy it with the keyboard.`}
      </p>
      <DialogFooter>
        <Button
          type="button"
          onClick={onDone}
        >
          I have stored the {noun}
        </Button>
      </DialogFooter>
    </div>
  );
};
