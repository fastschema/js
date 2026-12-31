import { CheckIcon, CopyIcon } from "lucide-react";
import { Fragment, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import type { FocusEvent } from "react";

type TextField = HTMLInputElement | HTMLTextAreaElement;
type CopyState = "none" | "copied" | "failed";

/** A text to copy. Several lines are shown in a larger field. */
export const CopyField = ({
  noun,
  label,
  value,
  copyLabel,
}: {
  /** What the texts call it, such as "key". */
  noun: string;
  label: string;
  value: string;
  /** The name of the button, if there are several. */
  copyLabel?: string;
}) => {
  const container = useRef<HTMLDivElement>(null);
  const [copyState, setCopyState] = useState<CopyState>("none");
  const isLong = value.includes("\n");

  const copy = async () => {
    try {
      // Browsers have no clipboard on pages without HTTPS.
      await navigator.clipboard.writeText(value);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
      container.current?.querySelector<TextField>("input, textarea")?.select();
    }
  };

  const field = {
    readOnly: true,
    "aria-label": label,
    className: "font-mono text-xs",
    value,
    onFocus: (event: FocusEvent<TextField>) => {
      event.target.select();
    },
  };

  return (
    <Fragment>
      <div
        ref={container}
        className="flex min-w-0 gap-2"
      >
        {isLong ? (
          <Textarea
            {...field}
            wrap="off"
          />
        ) : (
          <Input {...field} />
        )}
        <Button
          type="button"
          variant="outline"
          aria-label={copyLabel}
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
    </Fragment>
  );
};
