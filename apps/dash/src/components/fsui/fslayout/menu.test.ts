import { expect, test } from "vitest";

import { isActiveSidebarMenuItem } from "./menu";

const isActive = (url: string, path: string) =>
  isActiveSidebarMenuItem({ title: "Item", url }, path);

test("marks the item of the page and of the pages below it", () => {
  expect(isActive("/content/post", "/content/post")).toBe(true);
  expect(isActive("/content/post", "/content/post/edit?id=1")).toBe(true);
  expect(isActive("/content/post", "/content/post?page=2")).toBe(true);
  expect(isActive("/content/post", "/content/post#top")).toBe(true);
});

test("does not mark an item whose url is only the start of another", () => {
  expect(isActive("/content/post", "/content/post_extra")).toBe(false);
  expect(isActive("/", "/users")).toBe(false);
});

test("compares names with special characters", () => {
  expect(isActive("/content/my post", "/content/my%20post")).toBe(true);
  expect(isActive("/content/post", "/content/100%")).toBe(false);
});

test("marks a group that holds the current page", () => {
  const group = { title: "Shop", items: [{ title: "A", url: "/content/a" }] };
  expect(isActiveSidebarMenuItem(group, "/content/a")).toBe(true);
  expect(isActiveSidebarMenuItem(group, "/content/ab")).toBe(false);
});
