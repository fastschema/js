import { CheckIcon, CopyIcon, TriangleAlertIcon } from "lucide-react";
import { useRef, useState } from "react";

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

import type { ApiKeyCreated } from "fastschema";

type CopyState = "none" | "copied" | "failed";

/** Shows a key right after its creation, the only time that this is possible. */
export const NewApiKey = ({
  apiKey,
  onDone,
}: {
  apiKey: ApiKeyCreated;
  onDone: () => void;
}) => {
  const input = useRef<HTMLInputElement>(null);
  const [copyState, setCopyState] = useState<CopyState>("none");

  const copy = async () => {
    try {
      // Browsers have no clipboard on pages without HTTPS.
      await navigator.clipboard.writeText(apiKey.key);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
      input.current?.select();
    }
  };

  return (
    <div className="grid min-w-0 gap-4">
      <DialogHeader>
        <DialogTitle>Copy the key now</DialogTitle>
        <DialogDescription>
          The key &quot;{apiKey.name}&quot; works until{" "}
          <Time
            value={apiKey.expires_at}
            format="datetime"
          />
          .
        </DialogDescription>
      </DialogHeader>
      <Alert>
        <TriangleAlertIcon />
        <AlertTitle>You cannot see this key again</AlertTitle>
        <AlertDescription>
          Store it in the secrets of your program. Never put it into code that
          runs in a browser or into a repository. If you lose it, create a new
          key and revoke this one.
        </AlertDescription>
      </Alert>
      <div className="flex gap-2">
        <Input
          ref={input}
          readOnly
          aria-label="API key"
          className="font-mono text-xs"
          value={apiKey.key}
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
          "The browser does not allow copying here. The key is selected, copy it with the keyboard."}
      </p>
      <DialogFooter>
        <Button
          type="button"
          onClick={onDone}
        >
          I have stored the key
        </Button>
      </DialogFooter>
    </div>
  );
};
