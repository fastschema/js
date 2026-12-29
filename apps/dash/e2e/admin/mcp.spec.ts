import { test, expect, request } from "@playwright/test";

import { createAdminApi, signedInContext, uniqueName } from "../fixtures/api";

// The server needs MCP_ENABLED=true.

test("the configuration for an AI client works with the new key", async ({
  browser,
}) => {
  const admin = await createAdminApi();
  const roleName = uniqueName("mcp");
  await admin.createRole(roleName, [
    { resource: "api.content.category.list", value: "allow" },
  ]);
  const context = await signedInContext(browser, "admin", "123");
  const page = await context.newPage();
  await page.goto("/dash/api-keys");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill(uniqueName("mcpkey"));
  await dialog.getByRole("checkbox", { name: roleName }).check();
  await dialog.getByRole("button", { name: "Create key" }).click();

  const text = await dialog.getByLabel("Client configuration").inputValue();
  const { url, headers } = JSON.parse(text).mcpServers.fastschema;
  const client = await request.newContext();
  const response = await client.post(url, {
    headers: {
      ...headers,
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": "2025-11-25",
    },
    data: { jsonrpc: "2.0", id: 1, method: "tools/list" },
  });
  expect(response.status()).toBe(200);
  const { result } = await response.json();
  expect(
    result.tools.map((tool: { name: string }) => tool.name).sort(),
  ).toStrictEqual(["describe_schema", "list_records", "list_schemas"]);

  // The dialog must fit in the window with the long key.
  const box = await dialog.boundingBox();
  expect(
    await dialog.evaluate((element) => element.scrollWidth),
  ).toBeLessThanOrEqual(Math.ceil(box?.width ?? 0));
  await dialog.getByRole("button", { name: "I have stored the key" }).click();
  await expect(dialog).toHaveCount(0);

  await client.dispose();
  await context.close();
  await admin.dispose();
});
