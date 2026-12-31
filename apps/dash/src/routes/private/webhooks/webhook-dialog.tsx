import { Fragment, useState } from "react";

import { useReturnFocus } from "@/components/fsui/fscommon/use-return-focus";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { WebhookForm } from "./webhook-form";
import { WebhookSecret } from "./webhook-secret";

import type { Webhook, WebhookWithSecret } from "fastschema";

/** What the dialog is about: a new webhook, one to edit or one to show. */
export type WebhookDialogState =
  | { mode: "create" }
  | { mode: "edit"; webhook: Webhook }
  | { mode: "secret"; webhook: WebhookWithSecret };

export const WebhookDialog = ({
  state,
  onChange,
  onSaved,
}: {
  state?: WebhookDialogState;
  onChange: (state?: WebhookDialogState) => void;
  onSaved: () => void;
}) => {
  const returnFocus = useReturnFocus(!!state);
  // The content stays while the dialog closes.
  const [last, setLast] = useState(state);
  if (state && state !== last) setLast(state);
  const shown = state ?? last;
  const hasSecret = state?.mode === "secret";

  // The secret is lost with the dialog, so only its own button closes it then.
  const keepSecret = (event: Event) => {
    if (hasSecret) event.preventDefault();
  };

  return (
    <Dialog
      open={!!state}
      onOpenChange={(open) => !open && onChange(undefined)}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto"
        showCloseButton={!hasSecret}
        onEscapeKeyDown={keepSecret}
        onInteractOutside={keepSecret}
        onCloseAutoFocus={(event) => {
          // Nothing keeps the secret after that.
          setLast(undefined);
          returnFocus(event);
        }}
      >
        {shown?.mode === "secret" ? (
          <WebhookSecret
            webhook={shown.webhook}
            onDone={() => onChange(undefined)}
          />
        ) : (
          shown && (
            <Fragment>
              <DialogHeader>
                <DialogTitle>
                  {shown.mode === "edit" ? "Edit webhook" : "Create a webhook"}
                </DialogTitle>
                <DialogDescription>
                  The server sends a signed request to the URL when content is
                  changed.
                </DialogDescription>
              </DialogHeader>
              <WebhookForm
                webhook={shown.mode === "edit" ? shown.webhook : undefined}
                onCreated={(webhook) => {
                  onChange({ mode: "secret", webhook });
                  onSaved();
                }}
                onUpdated={() => {
                  onChange(undefined);
                  onSaved();
                }}
              />
            </Fragment>
          )
        )}
      </DialogContent>
    </Dialog>
  );
};
