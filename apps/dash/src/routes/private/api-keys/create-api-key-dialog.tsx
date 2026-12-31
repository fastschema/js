import { Fragment, useState } from "react";

import { useReturnFocus } from "@/components/fsui/fscommon/use-return-focus";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { CreateApiKeyForm } from "./create-api-key-form";
import { NewApiKey } from "./new-api-key";

import type { ApiKeyCreated } from "fastschema";

export const CreateApiKeyDialog = ({
  open,
  maxLifetime,
  hasMcp,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  maxLifetime: number;
  /** Whether AI clients can connect to this server. */
  hasMcp: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called when the key is stored, so that nothing replaces it before. */
  onCreated: () => void;
}) => {
  const returnFocus = useReturnFocus(open);
  const [created, setCreated] = useState<ApiKeyCreated>();

  const close = () => {
    onOpenChange(false);
    if (created) onCreated();
    setCreated(undefined);
  };

  // The key is lost with the dialog, so only its own button closes it then.
  const keepKey = (event: Event) => {
    if (created) event.preventDefault();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto"
        showCloseButton={!created}
        onEscapeKeyDown={keepKey}
        onInteractOutside={keepKey}
        onCloseAutoFocus={returnFocus}
      >
        {created ? (
          <NewApiKey
            apiKey={created}
            hasMcp={hasMcp}
            onDone={close}
          />
        ) : (
          <Fragment>
            <DialogHeader>
              <DialogTitle>Create an API key</DialogTitle>
              <DialogDescription>
                A program uses the key instead of a login. The roles and the
                expiry cannot be changed later.
              </DialogDescription>
            </DialogHeader>
            <CreateApiKeyForm
              maxLifetime={maxLifetime}
              onCreated={setCreated}
            />
          </Fragment>
        )}
      </DialogContent>
    </Dialog>
  );
};
