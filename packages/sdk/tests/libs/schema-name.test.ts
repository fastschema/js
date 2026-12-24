import { describe, expect, it } from "vitest";

import { FIELD_NAME_REGEX, SCHEMA_NAME_REGEX } from "../../src/types/schema";

describe("schema names", () => {
  it.each(["post", "my-page", "my page", "2024_event", "bài_viết", "_x"])(
    "accepts %s, like the server",
    (name) => expect(SCHEMA_NAME_REGEX.test(name)).toBe(true),
  );

  it.each(["", "-a", " a", "a/b", "a.b", "a?b"])("refuses '%s'", (name) =>
    expect(SCHEMA_NAME_REGEX.test(name)).toBe(false),
  );

  it("keeps the stricter rule for field names", () => {
    expect(FIELD_NAME_REGEX.test("my-field")).toBe(false);
  });
});
