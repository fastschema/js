import { CopyField } from "@/components/copy-field";
import { appBaseUrl } from "@/lib/api-base-url";

/** Shows how a client for the Model Context Protocol uses a new key. */
export const McpClientConfig = ({ apiKey }: { apiKey: string }) => {
  const config = {
    mcpServers: {
      fastschema: {
        type: "http",
        url: `${appBaseUrl}/api/mcp`,
        headers: { Authorization: `Bearer ${apiKey}` },
      },
    },
  };

  return (
    <section className="grid min-w-0 gap-2">
      <h3 className="text-sm font-medium">Connect an AI client</h3>
      <p className="text-muted-foreground text-sm">
        An AI client that supports MCP can use this key to work with the
        content. Most clients read a configuration like this one. Do not commit
        it, because it contains the key.
      </p>
      <CopyField
        noun="configuration"
        label="Client configuration"
        copyLabel="Copy configuration"
        value={JSON.stringify(config, null, 2)}
      />
    </section>
  );
};
