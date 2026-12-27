import { expect, test } from "vitest";

import { getSidebarMenuGroups } from "./sidebar";

const titles = (hasWebhooks: boolean) =>
  getSidebarMenuGroups([], hasWebhooks).main.flatMap(({ items }) =>
    items.map(({ title }) => title),
  );

test("shows webhooks only if the server says that they are on", () => {
  expect(titles(true)).toContain("Webhooks");
  expect(titles(false)).not.toContain("Webhooks");
});
