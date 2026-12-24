import { describe, expect, test } from "vitest";

import { toEditorContent } from "./plain-text";

const text = (value: string) => ({ type: "text", text: value });
const br = { type: "hardBreak" };
const p = (...content: object[]) => ({ type: "paragraph", content });

describe("toEditorContent", () => {
  test("leaves HTML and the empty value alone", () => {
    expect(toEditorContent("")).toBe("");
    expect(toEditorContent("<p>a</p>\n<p>b</p>")).toBe("<p>a</p>\n<p>b</p>");
    expect(toEditorContent("a<br>b")).toBe("a<br>b");
  });

  test("keeps the line breaks of plain text", () => {
    expect(toEditorContent("one\ntwo\r\n\r\nthree")).toEqual({
      type: "doc",
      content: [p(text("one"), br, text("two")), p(text("three"))],
    });
  });

  test("keeps extra empty lines", () => {
    expect(toEditorContent("a\n\n\nb")).toEqual({
      type: "doc",
      content: [p(text("a")), p(br, text("b"))],
    });
  });

  test("reads comparison signs as text", () => {
    expect(toEditorContent("a < b & c > d")).toEqual({
      type: "doc",
      content: [p(text("a < b & c > d"))],
    });
  });
});
