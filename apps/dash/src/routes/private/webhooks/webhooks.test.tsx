import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { useAppLayoutState } from "@/components/fsui/fslayout";

import { DeliveriesPage } from "./deliveries.lazy";
import { WebhooksPage } from "./webhooks.lazy";

import type { ComponentType } from "react";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  createLazyRoute: () => () => ({}),
  Link: ({ to, search: _, ...props }: { to: string; search?: object }) => (
    <a
      href={to}
      {...props}
    />
  ),
}));

const SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";
const webhook = {
  id: "w1",
  name: "Index",
  url: "https://example.com/hook",
  schemas: ["post", "gone"],
  events: ["content.create"],
  active: true,
  disabled_reason: "",
  failures: 0,
  failing_since: null,
  previous_secret_until: null,
};
const delivery = {
  id: "d1",
  webhook_id: "w1",
  event: "content.create",
  schema: "post",
  record_id: "7",
  status: "failed",
  attempts: 10,
  created_at: "2026-01-01T00:00:00Z",
  next_attempt_at: null,
  last_attempt_at: "2026-01-01T00:00:00Z",
  finished_at: "2026-01-01T00:00:00Z",
  response_status: 500,
  duration_ms: 12,
  error: "The receiver answered with status 500",
};
const api = {
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  rotate: vi.fn(),
  test: vi.fn(),
  deliveries: vi.fn(),
  delivery: vi.fn(),
  resend: vi.fn(),
};
const context = {
  fastschema: {
    webhooks: () => api,
    state: () => ({
      appConfig: { schemas: [{ name: "post" }, { name: "session" }] },
    }),
  },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

// The layout shows the actions of a page, so it is rendered here as well.
const Header = () => useAppLayoutState((state) => state.pageInfo.actions);

const show = (Page: ComponentType, search = "") =>
  render(
    <NuqsTestingAdapter searchParams={search}>
      <FastSchemaContext.Provider value={context}>
        <Header />
        <Page />
      </FastSchemaContext.Provider>
    </NuqsTestingAdapter>,
  );

const choose = async (item: string) => {
  const menu = await screen.findByRole("button", {
    name: "Open menu of Index",
  });
  fireEvent.keyDown(menu, { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
});
beforeEach(() => {
  for (const mock of Object.values(api)) mock.mockReset();
  api.list.mockResolvedValue({ items: [webhook] });
  api.deliveries.mockResolvedValue({
    total: 1,
    last_page: 1,
    items: [delivery],
  });
  api.delivery.mockResolvedValue({
    ...delivery,
    payload: '{"type":"content.create","data":{"id":7}}',
    response_body: "<b>broken</b>",
  });
});
afterEach(cleanup);

test("creates a webhook and shows its secret once", async () => {
  expect.hasAssertions();
  api.create.mockResolvedValue({ ...webhook, secret: SECRET });
  show(WebhooksPage);
  fireEvent.click(await screen.findByRole("button", { name: "Create" }));
  click("Create webhook");
  await screen.findByText("Enter a name");
  await screen.findByText("Enter a URL that begins with https://");
  await screen.findByText("Select at least one schema");
  expect(screen.queryByRole("checkbox", { name: "session" })).toBeNull();
  expect(api.create).not.toHaveBeenCalled();

  type("Name", " Index ");
  type("URL", "http://example.com/hook");
  await screen.findByText(/does not use HTTPS/);
  type("URL", "https://example.com/hook");
  expect(screen.queryByText(/does not use HTTPS/)).toBeNull();
  fireEvent.click(screen.getByRole("checkbox", { name: "post" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Delete" }));
  click("Create webhook");

  const shown = await screen.findByLabelText<HTMLInputElement>("Secret");
  expect(shown.value).toBe(SECRET);
  expect(api.create).toHaveBeenCalledExactlyOnceWith({
    name: "Index",
    url: "https://example.com/hook",
    schemas: ["post"],
    events: ["content.create", "content.update"],
  });

  fireEvent.keyDown(shown, { key: "Escape" });
  expect(screen.getByLabelText("Secret")).toBeDefined();
  click("I have stored the secret");
  await waitFor(() => expect(screen.queryByLabelText("Secret")).toBeNull());
  expect(document.body.innerHTML).not.toContain(SECRET);
});

test("all schemas replace the single ones", async () => {
  expect.hasAssertions();
  api.create.mockResolvedValue({ ...webhook, secret: SECRET });
  show(WebhooksPage);
  fireEvent.click(await screen.findByRole("button", { name: "Create" }));
  type("Name", "All");
  type("URL", "https://example.com");
  fireEvent.click(screen.getByRole("checkbox", { name: "post" }));
  fireEvent.click(screen.getByRole("checkbox", { name: /All schemas/ }));
  expect(
    screen.getByRole<HTMLButtonElement>("checkbox", { name: "post" }).disabled,
  ).toBe(true);
  click("Create webhook");
  await screen.findByLabelText("Secret");
  expect(api.create.mock.calls[0][0].schemas).toStrictEqual(["*"]);
});

test("edits a webhook, keeps a deleted schema and shows the error", async () => {
  expect.hasAssertions();
  api.update.mockRejectedValueOnce(
    new FsRequestError("The address 10.0.0.1 is not public", 422),
  );
  api.update.mockResolvedValue(webhook);
  show(WebhooksPage);
  await choose("Edit");
  type("URL", "https://10.0.0.1/");
  click("Save");
  await screen.findByText("The address 10.0.0.1 is not public");
  type("URL", "https://example.org/");
  click("Save");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(api.update).toHaveBeenLastCalledWith("w1", {
    name: "Index",
    url: "https://example.org/",
    schemas: ["post", "gone"],
    events: ["content.create"],
  });
  expect(api.list).toHaveBeenCalledTimes(2);
});

test("shows why a webhook is off and turns it on", async () => {
  expect.hasAssertions();
  api.list.mockResolvedValue({
    items: [
      { ...webhook, active: false, disabled_reason: "No success for 5 days" },
    ],
  });
  api.update.mockResolvedValue(webhook);
  show(WebhooksPage);
  await screen.findByText("No success for 5 days");
  expect(screen.getByText("off")).toBeDefined();
  await choose("Turn on");
  await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2));
  expect(api.update).toHaveBeenCalledExactlyOnceWith("w1", { active: true });
});

test("rotates and deletes only after a question", async () => {
  expect.hasAssertions();
  api.rotate.mockResolvedValue({
    ...webhook,
    secret: SECRET,
    previous_secret_until: "2099-01-01T00:00:00Z",
  });
  api.delete.mockResolvedValue(webhook);
  show(WebhooksPage);
  await choose("Rotate the secret");
  expect(api.rotate).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Rotate" }));
  const shown = await screen.findByLabelText<HTMLInputElement>("Secret");
  expect(shown.value).toBe(SECRET);
  expect(screen.getByText(/The old secret can be used until/)).toBeDefined();
  click("I have stored the secret");

  await choose("Delete");
  expect(api.delete).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledExactlyOnceWith("w1"));
});

test("sends a test and shows the answer as text", async () => {
  expect.hasAssertions();
  api.test.mockResolvedValue({ ...delivery, event: "webhook.test" });
  show(WebhooksPage);
  await choose("Send a test");
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByText("<b>broken</b>");
  expect(within(dialog).getByText("Status 500 after 12 ms")).toBeDefined();
  expect(api.delivery).toHaveBeenCalledWith("d1");
});

test("filters the deliveries and sends one again", async () => {
  expect.hasAssertions();
  show(DeliveriesPage, "?webhook=w1&status=failed&page=2");
  await screen.findByText("The receiver answered with status 500");
  expect(api.deliveries).toHaveBeenLastCalledWith({
    webhook: "w1",
    status: "failed",
    page: 2,
    limit: 20,
  });
  expect(
    within(screen.getAllByRole("row")[1]).getByText("Index"),
  ).toBeDefined();

  click("Details");
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByText(/"id": 7/);
  api.resend.mockResolvedValue({ ...delivery, status: "pending" });
  api.delivery.mockResolvedValue({ ...delivery, status: "success", error: "" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Send again" }));
  await within(dialog).findByText("success");
  expect(api.resend).toHaveBeenCalledExactlyOnceWith("d1");
});

test.each([
  ["Only root users can manage webhooks", "You do not have access"],
  ["Webhooks are turned off", "Webhooks are turned off"],
])("explains the answer %s", async (message, title) => {
  expect.hasAssertions();
  api.list.mockRejectedValue(new FsRequestError(message, 403));
  api.deliveries.mockRejectedValue(new FsRequestError(message, 403));
  show(WebhooksPage);
  await screen.findByRole("heading", { name: title });
  expect(screen.queryByRole("button", { name: "Create" })).toBeNull();
  cleanup();
  show(DeliveriesPage);
  await screen.findByRole("heading", { name: title });
});
