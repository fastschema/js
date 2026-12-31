import { createLazyRoute, Link } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { CirclePlusIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { DeleteConfirmDialog } from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { FsTable } from "@/components/fsui/fstable/fstable";
import { Button } from "@/components/ui/button";

import { DeliveryDialog } from "./delivery-dialog";
import { useLoad } from "./use-load";
import { webhookColumns } from "./webhook-columns";
import { WebhookDialog, type WebhookDialogState } from "./webhook-dialog";
import { WebhookError } from "./webhook-error";

import type { Webhook } from "fastschema";

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const WebhooksPage = () => {
  const { fastschema } = useFastSchema();
  const load = useCallback(() => fastschema.webhooks().list(), [fastschema]);
  const { data, loading, error, reload } = useLoad(load);
  const [dialog, setDialog] = useState<WebhookDialogState>();
  const [question, setQuestion] = useState<{
    action: "rotate" | "delete";
    webhook: Webhook;
  }>();
  const [isPending, setIsPending] = useState(false);
  const [testId, setTestId] = useState<string>();

  const columns = useMemo(
    () =>
      webhookColumns({
        onEdit: (webhook) => setDialog({ mode: "edit", webhook }),
        onRotate: (webhook) => setQuestion({ action: "rotate", webhook }),
        onDelete: (webhook) => setQuestion({ action: "delete", webhook }),
        onTest: (webhook) => {
          const toastId = toast.loading("Waiting for the receiver...");
          fastschema
            .webhooks()
            .test(webhook.id)
            .then(({ id }) => {
              toast.dismiss(toastId);
              setTestId(id);
            })
            .catch((error_: unknown) =>
              toast.error(messageOf(error_), { id: toastId }),
            );
        },
        onToggle: (webhook) => {
          const active = !webhook.active;
          fastschema
            .webhooks()
            .update(webhook.id, { active })
            .then(() => {
              toast.success(
                `The webhook "${webhook.name}" is ${active ? "on" : "off"}`,
              );
              reload();
            })
            .catch((error_: unknown) => toast.error(messageOf(error_)));
        },
      }),
    [fastschema, reload],
  );

  useSetPageInfo({
    title: "Webhooks",
    subtitle: "Signed requests to other programs when content is changed.",
    breadcrumbs: [{ title: "Webhooks", href: "/webhooks" }],
    actions: data && !error && (
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          asChild
        >
          <Link to="/webhooks/deliveries">Deliveries</Link>
        </Button>
        <Button
          size="sm"
          onClick={() => setDialog({ mode: "create" })}
        >
          <CirclePlusIcon />
          Create
        </Button>
      </div>
    ),
  });

  const confirm = async () => {
    if (!question) return;
    const { action, webhook } = question;
    setIsPending(true);
    try {
      if (action === "rotate") {
        const rotated = await fastschema.webhooks().rotate(webhook.id);
        setDialog({ mode: "secret", webhook: rotated });
      } else {
        await fastschema.webhooks().delete(webhook.id);
        toast.success(`The webhook "${webhook.name}" is deleted`);
      }
      setQuestion(undefined);
      reload();
    } catch (error_) {
      toast.error(messageOf(error_));
    } finally {
      setIsPending(false);
    }
  };

  if (error) {
    return (
      <WebhookError
        error={error}
        onRetry={reload}
      />
    );
  }

  const isRotation = question?.action === "rotate";
  return (
    <div className="grid grid-cols-1 gap-4">
      <FsTable
        data={data?.items ?? []}
        columns={columns}
        isLoading={loading && !data}
        isFetching={loading}
        getRowId={(row) => row.id}
        emptyState={
          <p className="text-muted-foreground p-6 text-center text-sm">
            There are no webhooks yet.
          </p>
        }
      />
      <WebhookDialog
        state={dialog}
        onChange={setDialog}
        onSaved={reload}
      />
      <DeliveryDialog
        id={testId}
        onClose={() => setTestId(undefined)}
      />
      <DeleteConfirmDialog
        open={!!question}
        onOpenChange={(open) => !open && setQuestion(undefined)}
        title={
          isRotation
            ? `Rotate the secret of "${question.webhook.name}"?`
            : `Delete the webhook "${question?.webhook.name ?? ""}"?`
        }
        description={
          isRotation
            ? "You get a new secret. The old one can be used for another 24 hours."
            : "Its deliveries are deleted too, also those that are not sent yet."
        }
        confirmLabel={isRotation ? "Rotate" : "Delete"}
        isPending={isPending}
        onConfirm={confirm}
      />
    </div>
  );
};

export const webhooksLazyRoute = createLazyRoute("/privateRoute/webhooks/")({
  component: WebhooksPage,
});
