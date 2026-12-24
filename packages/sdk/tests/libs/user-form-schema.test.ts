import { describe, expect, it } from "vitest";

import { userFormSchema } from "src/types/auth";

const errorsOf = (values: Record<string, unknown>) =>
  userFormSchema
    .safeParse({ username: "jane", email: "jane@example.com", ...values })
    .error?.issues.map(({ path, message }) => [path.join("."), message]) ?? [];

describe("userFormSchema", () => {
  it.each(["jane.doe", "jane-doe", "jane@example.com", "Đặng"])(
    "accepts the name %s, as the server does",
    (username) => expect(errorsOf({ username })).toEqual([]),
  );

  it.each(["", "  "])("refuses the empty name '%s'", (username) => {
    expect(errorsOf({ username })).toEqual([["username", "Enter a username"]]);
  });

  it.each([undefined, null, ""])("asks for an email instead of %s", (email) => {
    expect(errorsOf({ email })).toEqual([["email", "Enter an email address"]]);
  });

  it("refuses an email that is not one", () => {
    expect(errorsOf({ email: "nope" })).toEqual([
      ["email", "Invalid email address"],
    ]);
  });

  it.each([undefined, null, "", "secret-2"])(
    "asks for the same password again, not %s",
    (password_confirmation) => {
      expect(errorsOf({ password: "secret-1", password_confirmation })).toEqual(
        [["password_confirmation", "Passwords do not match"]],
      );
    },
  );

  it("accepts equal passwords, and none at all", () => {
    expect(
      errorsOf({ password: "secret-1", password_confirmation: "secret-1" }),
    ).toEqual([]);
    expect(errorsOf({})).toEqual([]);
    expect(errorsOf({ password: "", password_confirmation: "" })).toEqual([]);
  });
});
