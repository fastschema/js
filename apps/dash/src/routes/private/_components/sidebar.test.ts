import { expect, test } from "vitest";

import { getSidebarMenuGroups } from "./sidebar";

const titles = (
  hasWebhooks: boolean,
  isRoot = true,
  hasJobs = false,
  hasBackups = false,
) =>
  getSidebarMenuGroups([], {
    isRoot,
    hasWebhooks,
    hasJobs,
    hasBackups,
  }).main.flatMap(({ items }) => items.map(({ title }) => title));

test("shows webhooks only if the server says that they are on", () => {
  expect(titles(true)).toContain("Webhooks");
  expect(titles(false)).not.toContain("Webhooks");
});

test("shows API keys only to root users", () => {
  expect(titles(true, true)).toContain("API Keys");
  expect(titles(true, false)).not.toContain("API Keys");
});

test("shows jobs only if the server says that a plugin has one", () => {
  expect(titles(false, true, true)).toContain("Jobs");
  expect(titles(true, true, false)).not.toContain("Jobs");
});

test("shows backups only if the server says that they are on", () => {
  expect(titles(false, true, false, true)).toContain("Backups");
  expect(titles(true, true, true, false)).not.toContain("Backups");
});
