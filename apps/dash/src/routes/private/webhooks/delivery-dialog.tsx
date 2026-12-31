import { useFastSchema } from "fastschema/react";
import { Fragment, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { AlertError, Loading, Time } from "@/components/fsui/fscommon";
import { useReturnFocus } from "@/components/fsui/fscommon/use-return-focus";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { useLoad } from "./use-load";
import { DeliveryBadge } from "./webhook-badges";
import { indentJson } from "./webhook-utils";

import type { WebhookDelivery } from "fastschema";
import type { ReactNode } from "react";

const POLL_INTERVAL = 2000;

const Text = ({ label, text }: { label: string; text: string }) => (
  <section className="grid min-w-0 gap-1">
    <h3 className="text-sm font-medium">{label}</h3>
    <pre
      // The keyboard can only scroll what has the focus.
      tabIndex={0}
      aria-label={label}
      className="bg-muted focus-visible:ring-ring max-h-64 overflow-auto rounded-md p-3 text-xs break-all whitespace-pre-wrap outline-none focus-visible:ring-2"
    >
      {text}
    </pre>
  </section>
);

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <Fragment>
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="min-w-0 break-words">{children}</dd>
  </Fragment>
);

const Details = ({ delivery }: { delivery: WebhookDelivery }) => (
  <Fragment>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <Row label="State">
        <DeliveryBadge status={delivery.status} />
      </Row>
      <Row label="Message ID">
        <span className="font-mono text-xs">{delivery.id}</span>
      </Row>
      <Row label="Attempts">{delivery.attempts}</Row>
      {delivery.last_attempt_at && (
        <Row label="Last attempt">
          <Time
            value={delivery.last_attempt_at}
            format="datetime"
          />
        </Row>
      )}
      {delivery.next_attempt_at && (
        <Row label="Next attempt">
          <Time
            value={delivery.next_attempt_at}
            format="datetime"
          />
        </Row>
      )}
      {delivery.last_attempt_at && (
        <Row label="Answer">
          {delivery.response_status
            ? `Status ${delivery.response_status} after ${delivery.duration_ms} ms`
            : "None"}
        </Row>
      )}
      {delivery.error && <Row label="Error">{delivery.error}</Row>}
    </dl>
    {delivery.payload && (
      <Text
        label="Message"
        text={indentJson(delivery.payload)}
      />
    )}
    {delivery.response_body && (
      <Text
        label="Start of the answer"
        text={delivery.response_body}
      />
    )}
  </Fragment>
);

/** Shows a delivery, and follows it while it is pending. */
export const DeliveryDialog = ({
  id,
  onClose,
  onResent,
}: {
  id?: string;
  onClose: () => void;
  onResent?: () => void;
}) => {
  const { fastschema } = useFastSchema();
  const returnFocus = useReturnFocus(!!id);
  // The content stays while the dialog closes.
  const [lastId, setLastId] = useState(id);
  if (id && id !== lastId) setLastId(id);
  const [isSending, setIsSending] = useState(false);

  const load = useCallback(
    async () => (lastId ? fastschema.webhooks().delivery(lastId) : undefined),
    [fastschema, lastId],
  );
  const { data, loading, error, reload } = useLoad(load);
  const delivery = data?.id === lastId ? data : undefined;
  const isPending = !!id && delivery?.status === "pending" && !loading;

  useEffect(() => {
    if (!isPending) return;
    const timer = setTimeout(reload, POLL_INTERVAL);
    return () => clearTimeout(timer);
  }, [isPending, reload]);

  const resend = async () => {
    if (!delivery) return;
    setIsSending(true);
    try {
      await fastschema.webhooks().resend(delivery.id);
      toast.success("The message will be sent again");
      reload();
      onResent?.();
    } catch (error_) {
      toast.error(error_ instanceof Error ? error_.message : String(error_));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog
      open={!!id}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader>
          <DialogTitle>
            {delivery ? `Delivery of ${delivery.event}` : "Delivery"}
          </DialogTitle>
          <DialogDescription>
            {delivery?.schema && (
              <span className="font-mono">
                {delivery.schema} {delivery.record_id},{" "}
              </span>
            )}
            <Time
              value={delivery?.created_at}
              format="datetime"
            />
          </DialogDescription>
        </DialogHeader>
        {delivery ? (
          <Details delivery={delivery} />
        ) : error ? (
          <AlertError
            title="The delivery could not be loaded"
            error={error}
          />
        ) : (
          <Loading />
        )}
        {delivery && delivery.status !== "pending" && (
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSending}
              onClick={resend}
            >
              Send again
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};
