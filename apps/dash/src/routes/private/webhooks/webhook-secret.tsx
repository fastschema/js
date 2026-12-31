import { Fragment } from "react";

import { Time } from "@/components/fsui/fscommon";
import { NewSecret } from "@/components/new-secret";

import type { WebhookWithSecret } from "fastschema";

export const WebhookSecret = ({
  webhook,
  onDone,
}: {
  webhook: WebhookWithSecret;
  onDone: () => void;
}) => (
  <NewSecret
    noun="secret"
    label="Secret"
    value={webhook.secret}
    description={
      <Fragment>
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
      </Fragment>
    }
    advice="Store it in the secrets of the receiver. If you lose it, rotate the secret of this webhook."
    onDone={onDone}
  />
);
