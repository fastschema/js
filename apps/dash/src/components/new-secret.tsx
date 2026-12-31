import { TriangleAlertIcon } from "lucide-react";

import { CopyField } from "@/components/copy-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { ReactNode } from "react";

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
  children,
  onDone,
}: {
  /** What the texts call it, such as "key". */
  noun: string;
  label: string;
  value: string;
  description: ReactNode;
  /** Where to store it, and what to do if it is lost. */
  advice: ReactNode;
  /** What else to do with it. */
  children?: ReactNode;
  onDone: () => void;
}) => (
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
    <CopyField
      noun={noun}
      label={label}
      value={value}
    />
    {children}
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
