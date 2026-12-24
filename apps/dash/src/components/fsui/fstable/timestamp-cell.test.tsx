// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { TimestampCell } from "./timestamp-cell";

afterEach(cleanup);

test("shows the day like the other pages, with the full time as tooltip", () => {
  render(<TimestampCell value="2026-04-05T12:30:15" />);
  const cell = screen.getByText("Apr 5, 2026");
  expect(cell.tagName).toBe("TIME");
  expect(cell.title).toMatch(/12:30:15\sPM \S+/);
});

test("shows a dash without a date", () => {
  const { container } = render(<TimestampCell value={null} />);
  expect(container.textContent).toBe("-");
});
