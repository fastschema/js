import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";

import { formatDuration } from "./job-utils";
import { JobsPage } from "./jobs.lazy";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  createLazyRoute: () => () => ({}),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const job = {
  plugin: "hello",
  name: "clean-up",
  schedule: "30 3 * * *",
  timezone: "Europe/Berlin",
  timeout: 60,
  next_run_at: "2026-01-02T02:30:00Z",
  running: false,
  state: "failed",
  error: "Error: own error\n    at cleanUp (plugin.js:3:9)",
  scheduled_at: "2026-01-01T02:30:00Z",
  started_at: "2026-01-01T02:30:00Z",
  finished_at: "2026-01-01T02:30:04Z",
  duration_ms: 4250,
  last_success_at: null,
};
const never = {
  ...job,
  name: "never",
  state: "",
  error: "",
  started_at: null,
  finished_at: null,
};
const api = { list: vi.fn(), run: vi.fn() };
const context = {
  fastschema: { jobs: () => api },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

const show = () =>
  render(
    <NuqsTestingAdapter>
      <FastSchemaContext.Provider value={context}>
        <JobsPage />
      </FastSchemaContext.Provider>
    </NuqsTestingAdapter>,
  );
const rowOf = async (name: string) => {
  const cell = await screen.findByText(name);
  const row = cell.closest<HTMLElement>('[data-slot="table-row"]');
  if (!row) throw new Error(`no row for ${name}`);
  return within(row);
};
const runButton = (name: string) =>
  screen.findByRole<HTMLButtonElement>("button", { name: `Run ${name} now` });

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
});
beforeEach(() => {
  for (const mock of [api.list, api.run, toast.success, toast.error]) {
    mock.mockReset();
  }
  api.list.mockResolvedValue({ enabled: true, items: [job, never] });
  api.run.mockResolvedValue({ ...job, running: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("the page of the jobs", () => {
  test("shows the last run with its error", async () => {
    expect.hasAssertions();
    show();
    const row = await rowOf("clean-up");
    expect(row.getByText("hello")).toBeDefined();
    expect(row.getByText("30 3 * * *")).toBeDefined();
    expect(row.getByText("Europe/Berlin")).toBeDefined();
    expect(row.getByText("failed")).toBeDefined();
    expect(row.getByText("Error: own error")).toBeDefined();
    expect(row.getByText(/at cleanUp/).closest("details")?.open).toBe(false);
    expect(row.getByText("4.2 s")).toBeDefined();
    const other = await rowOf("never");
    expect(other.getByText("never run")).toBeDefined();
  });

  test("starts a job and looks again until it has ended", async () => {
    expect.hasAssertions();
    show();
    const button = await runButton("clean-up");
    vi.useFakeTimers();
    const running = { ...job, running: true, state: "running", error: "" };
    api.list.mockResolvedValue({ enabled: true, items: [running] });
    fireEvent.click(button);
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(api.run).toHaveBeenCalledExactlyOnceWith("hello", "clean-up");
    expect(toast.success).toHaveBeenCalledWith('The job "clean-up" is started');
    expect(api.list).toHaveBeenCalledTimes(2);
    expect(screen.getByText("running")).toBeDefined();

    const ended = { ...job, state: "success", error: "" };
    api.list.mockResolvedValue({ enabled: true, items: [ended] });
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(screen.getByText("success")).toBeDefined();
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(api.list).toHaveBeenCalledTimes(3);
  });

  test("cannot start a job that runs", async () => {
    expect.hasAssertions();
    api.list.mockResolvedValue({
      enabled: true,
      items: [{ ...job, running: true, state: "waiting" }],
    });
    show();
    const button = await runButton("clean-up");
    expect(button.disabled).toBe(true);
  });

  test("shows why a job is not started", async () => {
    expect.hasAssertions();
    api.run.mockRejectedValue(new FsRequestError("The job runs already", 409));
    show();
    fireEvent.click(await runButton("clean-up"));
    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("The job runs already"),
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  test("says that this server runs no jobs", async () => {
    expect.hasAssertions();
    api.list.mockResolvedValue({ enabled: false, items: [job] });
    show();
    const button = await runButton("clean-up");
    expect(button.disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain(
      "APP_PLUGIN_JOBS is false",
    );
  });
});

test("formats a duration", () => {
  expect([0, 999, 1000, 59_999, 60_000, 3_725_000].map(formatDuration)).toEqual(
    ["0 ms", "999 ms", "1 s", "59.9 s", "1 min 0 s", "62 min 5 s"],
  );
});
