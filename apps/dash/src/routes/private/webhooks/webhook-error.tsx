import { FsRequestError } from "fastschema";

import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/describe-error";

const explain = (error: Error) => {
  if (!(error instanceof FsRequestError) || error.status !== 403) {
    return describeError(error);
  }
  return /turned off/i.test(error.message)
    ? {
        title: "Webhooks are turned off",
        text: "The configuration of this server does not turn them on.",
        detail: error.message,
      }
    : {
        title: "You do not have access",
        text: "Only users with a root role can manage webhooks.",
      };
};

export const WebhookError = ({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) => (
  <MessagePage
    {...explain(error)}
    actions={
      <Button
        size="sm"
        variant="outline"
        onClick={onRetry}
      >
        Try again
      </Button>
    }
  />
);
