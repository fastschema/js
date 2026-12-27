import { createHmac } from "node:crypto";
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";

import { test, expect, type Page } from "@playwright/test";

import {
  createAdminApi,
  signedInContext,
  uniqueName,
  type AdminApi,
} from "../fixtures/api";

import type { AddressInfo } from "node:net";

// The server needs WEBHOOK_ENABLED=true and OUTBOUND_ALLOWED_NETWORKS=127.0.0.1.

interface Received {
  headers: IncomingHttpHeaders;
  body: string;
}

const signature = (secret: string, { headers, body }: Received) => {
  const key = Buffer.from(secret.replace("whsec_", ""), "base64");
  const text = `${headers["webhook-id"]}.${headers["webhook-timestamp"]}.${body}`;
  return `v1,${createHmac("sha256", key).update(text).digest("base64")}`;
};

const rowsOf = (page: Page) =>
  page.locator('[data-slot="table-body"] [data-slot="table-row"]');

test.describe("webhooks", () => {
  let admin: AdminApi;
  let receiver: Server;
  let url: string;
  let received: Received[];
  let status: number;
  let ids: string[];

  test.beforeEach(async () => {
    admin = await createAdminApi();
    received = [];
    status = 200;
    ids = [];
    receiver = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => {
        received.push({
          headers: request.headers,
          body: Buffer.concat(chunks).toString(),
        });
        response.writeHead(status).end(`answer ${status}`);
      });
    });
    await new Promise<void>((done) => receiver.listen(0, "127.0.0.1", done));
    url = `http://127.0.0.1:${(receiver.address() as AddressInfo).port}/hook`;
  });
  test.afterEach(async () => {
    for (const id of ids) await admin.call("DELETE", `/webhook/${id}`);
    await admin.dispose();
    await new Promise((done) => receiver.close(done));
  });

  const createWebhook = async (schema: string) => {
    const webhook = await admin.call("POST", "/webhook", {
      name: uniqueName("hook"),
      url,
      schemas: [schema],
      events: ["content.create"],
    });
    ids.push(webhook.id);
    return webhook as { id: string; name: string };
  };

  test("a webhook is created and an event is delivered", async ({
    browser,
  }) => {
    const schema = await admin.createSchema([
      { type: "string", name: "title" },
    ]);
    const name = uniqueName("hook");
    const context = await signedInContext(browser, "admin", "123");
    const page = await context.newPage();
    await page.goto("/dash/");
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Webhooks" })
      .click();
    await page.getByRole("button", { name: "Create", exact: true }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill(name);
    await dialog.getByLabel("URL").fill("http://169.254.169.254/latest");
    await expect(dialog.getByText("does not use HTTPS")).toBeVisible();
    await dialog.getByRole("checkbox", { name: schema }).check();
    await dialog.getByRole("button", { name: "Create webhook" }).click();
    await expect(dialog.getByText("is not public")).toBeVisible();
    await dialog.getByLabel("URL").fill(url);
    await dialog.getByRole("button", { name: "Create webhook" }).click();

    await expect(
      dialog.getByText("You cannot see this secret again"),
    ).toBeVisible();
    const secret = await dialog.getByLabel("Secret").inputValue();
    expect(secret).toMatch(/^whsec_/);
    await page.keyboard.press("Escape");
    await dialog
      .getByRole("button", { name: "I have stored the secret" })
      .click();
    await expect(dialog).toHaveCount(0);
    expect(await page.content()).not.toContain(secret);

    const row = rowsOf(page).filter({ hasText: name });
    await expect(row).toContainText("active");
    const { items } = await admin.call<{
      items: { id: string; name: string }[];
    }>("GET", "/webhook");
    ids.push(items.find((item) => item.name === name)!.id);

    const record = await admin.call("POST", `/content/${schema}`, {
      title: "Hello",
    });
    await expect.poll(() => received.length).toBe(1);
    expect(received[0].headers["webhook-signature"]).toBe(
      signature(secret, received[0]),
    );
    expect(JSON.parse(received[0].body)).toMatchObject({
      id: received[0].headers["webhook-id"],
      type: "content.create",
      schema,
      data: { id: record.id, title: "Hello" },
    });

    await row.getByRole("button", { name: `Open menu of ${name}` }).click();
    await page.getByRole("menuitem", { name: "Show deliveries" }).click();
    await expect(page).toHaveURL(/webhook=/);
    await expect(rowsOf(page)).toHaveCount(1);
    await expect(rowsOf(page)).toContainText("success");
    await page.getByRole("button", { name: "Details" }).click();
    await expect(dialog.getByText('"title": "Hello"')).toBeVisible();
    await expect(dialog.getByText("answer 200")).toBeVisible();
    await context.close();
  });

  test("a failed event is sent again", async ({ browser }) => {
    const schema = await admin.createSchema([
      { type: "string", name: "title" },
    ]);
    const webhook = await createWebhook(schema);
    status = 500;
    await admin.call("POST", `/content/${schema}`, { title: "Again" });
    await expect.poll(() => received.length).toBe(1);
    // A test message has one attempt, so it fails at once.
    await admin.call("POST", `/webhook/${webhook.id}/test`);

    const context = await signedInContext(browser, "admin", "123");
    const page = await context.newPage();
    await page.goto(`/dash/webhooks/deliveries?webhook=${webhook.id}`);
    await expect(rowsOf(page)).toHaveCount(2);
    await expect(rowsOf(page).nth(1)).toContainText("status 500");

    await page.getByLabel("State").click();
    await page.getByRole("option", { name: "failed" }).click();
    await expect(rowsOf(page)).toHaveCount(1);
    await expect(rowsOf(page)).toContainText("webhook.test");
    await page.getByRole("button", { name: "Details" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("answer 500")).toBeVisible();
    const failed = received.at(-1)!;

    status = 204;
    await dialog.getByRole("button", { name: "Send again" }).click();
    await expect(dialog.getByText("success")).toBeVisible();
    await expect
      .poll(() => received.filter(({ body }) => body === failed.body).length)
      .toBe(2);
    await page.keyboard.press("Escape");
    await expect(page.getByText("There are no deliveries")).toBeVisible();
    await context.close();
  });

  test("a webhook is tested, rotated, turned off and deleted", async ({
    browser,
  }) => {
    const webhook = await createWebhook("category");
    const context = await signedInContext(browser, "admin", "123");
    const page = await context.newPage();
    await page.goto("/dash/webhooks");
    const row = rowsOf(page).filter({ hasText: webhook.name });
    const choose = async (item: string) => {
      // The last menu gives the focus back when it is gone, which would close a new one.
      await expect(page.getByRole("menu")).toHaveCount(0);
      await row
        .getByRole("button", { name: `Open menu of ${webhook.name}` })
        .click();
      await page.getByRole("menuitem", { name: item }).click();
    };
    const dialog = page.getByRole("dialog");

    await choose("Send a test");
    await expect(dialog.getByText("answer 200")).toBeVisible();
    await page.keyboard.press("Escape");

    await choose("Rotate the secret");
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Rotate" })
      .click();
    const secret = await dialog.getByLabel("Secret").inputValue();
    await dialog
      .getByRole("button", { name: "I have stored the secret" })
      .click();
    await choose("Send a test");
    await expect(dialog.getByText("answer 200")).toBeVisible();
    await page.keyboard.press("Escape");
    const signatures = String(
      received.at(-1)!.headers["webhook-signature"],
    ).split(" ");
    expect(signatures).toHaveLength(2);
    expect(signatures).toContain(signature(secret, received.at(-1)!));

    await choose("Turn off");
    await expect(row).toContainText("off");
    await choose("Delete");
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(row).toHaveCount(0);
    ids = [];
    await context.close();
  });

  test("a user without a root role has no access", async ({ browser }) => {
    const username = uniqueName("nohooks");
    const role = await admin.createRole(username, [
      { resource: "api.config", value: "allow" },
      { resource: "api.webhook.*", value: "allow" },
    ]);
    await admin.createUser(username, [role.id]);

    const context = await signedInContext(browser, username);
    const page = await context.newPage();
    for (const path of ["/dash/webhooks", "/dash/webhooks/deliveries"]) {
      await page.goto(path);
      await expect(page.getByText("You do not have access")).toBeVisible();
    }
    await expect(
      page.getByRole("button", { name: "Create", exact: true }),
    ).toHaveCount(0);
    const menu = page.getByRole("navigation", { name: "Main" });
    await expect(menu.getByRole("link", { name: "Users" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Webhooks" })).toHaveCount(0);
    await context.close();
  });
});
