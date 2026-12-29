import { Fragment } from "react";

import { Time } from "@/components/fsui/fscommon";
import { NewSecret } from "@/components/new-secret";

import { McpClientConfig } from "./mcp-client-config";

import type { ApiKeyCreated } from "fastschema";

export const NewApiKey = ({
  apiKey,
  hasMcp,
  onDone,
}: {
  apiKey: ApiKeyCreated;
  hasMcp: boolean;
  onDone: () => void;
}) => (
  <NewSecret
    noun="key"
    label="API key"
    value={apiKey.key}
    description={
      <Fragment>
        The key &quot;{apiKey.name}&quot; works until{" "}
        <Time
          value={apiKey.expires_at}
          format="datetime"
        />
        .
      </Fragment>
    }
    advice="Store it in the secrets of your program. Never put it into code that runs in a browser or into a repository. If you lose it, create a new key and revoke this one."
    onDone={onDone}
  >
    {hasMcp && <McpClientConfig apiKey={apiKey.key} />}
  </NewSecret>
);
