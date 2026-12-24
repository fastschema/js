// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { Pagination } from "../fsmedia/pagination";

import { ButtonCopy } from "./button-copy";

afterEach(cleanup);

test("the copy button has a name with and without text", () => {
  render(<ButtonCopy content="a" />);
  expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  cleanup();
  render(<ButtonCopy content="a">Copy URL</ButtonCopy>);
  expect(screen.getByRole("button", { name: "Copy URL" })).toBeTruthy();
});

test("the pages of the files say where they lead and which one is open", () => {
  render(
    <Pagination
      currentPage={2}
      totalPages={3}
      onPageChange={() => {}}
    />,
  );
  expect(screen.getByRole("navigation", { name: "Pages" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Previous page" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Next page" })).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "2", current: "page" }),
  ).toBeTruthy();
});
