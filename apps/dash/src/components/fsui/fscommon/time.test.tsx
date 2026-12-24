import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { formatDate, formatDateTime, formatRelative, Time } from "./time";

// Without a zone it is local time, so the test does not depend on the machine.
const noon = "2026-04-05T12:30:15";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-04-05T14:30:15"));
});
afterEach(() => vi.useRealTimers());

test("has one form for the day, one with the time and one relative", () => {
  expect(formatDate(noon)).toBe("Apr 5, 2026");
  expect(formatDateTime(noon)).toMatch(/^Apr 5, 2026, 12:30:15\sPM$/);
  expect(formatRelative(noon)).toBe("about 2 hours ago");
});

test("is empty for a missing, broken or zero date", () => {
  for (const value of [undefined, null, "", "soon", "0001-01-01T00:00:00Z"]) {
    expect(formatDate(value)).toBe("");
    expect(formatDateTime(value)).toBe("");
    expect(formatRelative(value)).toBe("");
  }
});

test("shows a day long ago, like a birthday", () => {
  expect(formatDate("1950-06-15T12:00:00")).toBe("Jun 15, 1950");
});

test("tells the full time with its zone in the tooltip", () => {
  render(
    <Time
      value={noon}
      format="relative"
    />,
  );
  const time = screen.getByText("about 2 hours ago");
  expect(time.tagName).toBe("TIME");
  expect(time.getAttribute("datetime")).toBe(new Date(noon).toISOString());
  expect(time.title).toMatch(/^Apr 5, 2026, 12:30:15\sPM (GMT|UTC|[A-Z]{3,4})/);
});

test("shows the fallback when there is no date", () => {
  const { container } = render(
    <Time
      value={null}
      fallback="Unknown"
    />,
  );
  expect(container.textContent).toBe("Unknown");
  expect(container.querySelector("time")).toBeNull();
});
