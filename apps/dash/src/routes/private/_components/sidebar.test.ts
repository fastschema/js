import { expect, test } from "vitest";

import { getSidebarMenuGroups } from "./sidebar";

const titles = (hasWebhooks: boolean, isRoot = true) =>
  getSidebarMenuGroups([], { isRoot, hasWebhooks }).main.flatMap(({ items }) =>
    items.map(({ title }) => title),
  );

test("shows webhooks only if the server says that they are on", () => {
  expect(titles(true)).toContain("Webhooks");
  expect(titles(false)).not.toContain("Webhooks");
});

test("shows API keys only to root users", () => {
  expect(titles(true, true)).toContain("API Keys");
  expect(titles(true, false)).not.toContain("API Keys");
});
