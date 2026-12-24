import { expect, test } from "vitest";

import { getDocumentTitle } from "./document-title";

const dashboard = { title: "Dashboard", href: "/" };

test("names the page and the application", () => {
  const breadcrumbs = [dashboard, { title: "Files", href: "/files" }];
  expect(getDocumentTitle({ title: "Files", breadcrumbs }, "Acme")).toBe(
    "Files - Acme",
  );
});

test("starts with the record, because a narrow tab cuts the end", () => {
  const breadcrumbs = [
    dashboard,
    { title: "Users", href: "/users" },
    { title: "jane" },
  ];
  expect(getDocumentTitle({ title: "Edit User", breadcrumbs }, "Acme")).toBe(
    "jane - Users - Acme",
  );
});

test("uses the title of a page without breadcrumbs", () => {
  const breadcrumbs = [dashboard];
  expect(
    getDocumentTitle({ title: "Page not found", breadcrumbs }, "Acme"),
  ).toBe("Page not found - Acme");
  expect(
    getDocumentTitle(
      { title: "Welcome, jane", tabTitle: "Dashboard", breadcrumbs },
      "Acme",
    ),
  ).toBe("Dashboard - Acme");
});

test("leaves out what is missing or repeated", () => {
  expect(getDocumentTitle({ title: "Acme" }, "Acme")).toBe("Acme");
  expect(getDocumentTitle({}, "Acme")).toBe("Acme");
  expect(getDocumentTitle({ title: "Files" })).toBe("Files");
});
