import { CheckIcon, CopyIcon, TriangleAlertIcon } from "lucide-react";
import { Fragment, useRef, useState } from "react";

import { Time } from "@/components/fsui/fscommon";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import type { WebhookWithSecret } from "fastschema";

/** Shows a secret right after its creation, the only time that is possible. */
export const WebhookSecret = ({
  webhook,
  onDone,
}: {
  webhook: WebhookWithSecret;
  onDone: () => void;
}) => {
  const input = useRef<HTMLInputElement>(null);
  const [copyState, setCopyState] = useState<"none" | "copied" | "failed">(
    "none",
  );

  const copy = async () => {
    try {
      // Browsers have no clipboard on pages without HTTPS.
      await navigator.clipboard.writeText(webhook.secret);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
      input.current?.select();
    }
  };

  return (
    <div className="grid min-w-0 gap-4">
      <DialogHeader>
        <DialogTitle>Copy the secret now</DialogTitle>
        <DialogDescription>
          The receiver of &quot;{webhook.name}&quot; needs it to verify that a
          message comes from this server.
          {webhook.previous_secret_until && (
            <Fragment>
              {" "}
              The old secret can be used until{" "}
              <Time
                value={webhook.previous_secret_until}
                format="datetime"
              />
              .
            </Fragment>
          )}
        </DialogDescription>
      </DialogHeader>
      <Alert>
        <TriangleAlertIcon />
        <AlertTitle>You cannot see this secret again</AlertTitle>
        <AlertDescription>
          Store it in the secrets of the receiver. If you lose it, rotate the
          secret of this webhook.
        </AlertDescription>
      </Alert>
      <div className="flex gap-2">
        <Input
          ref={input}
          readOnly
          aria-label="Secret"
          className="font-mono text-xs"
          value={webhook.secret}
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
          "The browser does not allow copying here. The secret is selected, copy it with the keyboard."}
      </p>
      <DialogFooter>
        <Button
          type="button"
          onClick={onDone}
        >
          I have stored the secret
        </Button>
      </DialogFooter>
    </div>
  );
};
