import { expect, test } from "vitest";

import { indentJson, isHttpUrl, schemasWithEvents } from "./webhook-utils";

import type { SchemaDefinition } from "fastschema";

test("offers the schemas that have events", () => {
  const schemas = [
    { name: "user" },
    { name: "post" },
    { name: "session" },
    { name: "role" },
    { name: "permission" },
    { name: "_activity" },
    { name: "posts_tags", is_junction_schema: true },
  ] as SchemaDefinition[];
  expect(schemasWithEvents(schemas)).toStrictEqual(["post", "user"]);
});

test("accepts web addresses only", () => {
  expect(isHttpUrl("https://example.com/a")).toBe(true);
  expect(isHttpUrl("http://example.com")).toBe(true);
  expect(isHttpUrl("ftp://example.com")).toBe(false);
  expect(isHttpUrl("example.com")).toBe(false);
});

test("indents JSON without a change of its values", () => {
  const text = String.raw`{"id":18446744073709551615,"text":"a{\"b\":[1,2]}\\","none":{},"list":[1,{"x":null}],"empty":[]}`;
  const indented = indentJson(text);
  expect(indented).toContain('"id": 18446744073709551615');
  expect(indented).toContain(String.raw`"text": "a{\"b\":[1,2]}\\"`);
  expect(indented).toBe(
    JSON.stringify(JSON.parse(text), null, 2).replace(
      "18446744073709552000",
      "18446744073709551615",
    ),
  );
});
