import { test, expect, type Page } from "@playwright/test";

import { signedInContext } from "../fixtures/api";

// The server needs a plugin "e2e-jobs" with these jobs, which run on January 1:
// - "good" ends without an error after two seconds,
// - "bad" throws new Error("own error").

const row = (page: Page, name: string) =>
  page
    .locator('[data-slot="table-body"] [data-slot="table-row"]')
    .filter({ hasText: name });

test("a root user starts jobs and sees their results", async ({ browser }) => {
  const context = await signedInContext(browser, "admin", "123");
  const page = await context.newPage();
  await page.goto("/dash/");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Jobs" })
    .click();
  await expect(page.getByRole("heading", { name: "Jobs" })).toBeVisible();

  const good = row(page, "good");
  await expect(good).toContainText("@yearly");
  await expect(good).toContainText("Jan 1, ");
  const run = good.getByRole("button", { name: "Run good now" });
  await run.click();
  await expect(page.getByText('The job "good" is started')).toBeVisible();
  await expect(good).toContainText("running");
  await expect(run).toBeDisabled();
  await expect(good).toContainText("success", { timeout: 15_000 });
  await expect(run).toBeEnabled();

  const bad = row(page, "bad");
  await bad.getByRole("button", { name: "Run bad now" }).click();
  await expect(bad).toContainText("failed", { timeout: 15_000 });
  const details = bad.getByText("Error: own error");
  await expect(details).toBeVisible();
  await expect(bad.getByText("plugin.js")).toBeHidden();
  await details.click();
  await expect(bad.getByText("plugin.js")).toBeVisible();
  await context.close();
});
