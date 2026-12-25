import { SearchParamError } from "@tanstack/react-router";
import { FsRequestError } from "fastschema";
import { expect, test } from "vitest";

import { describeError } from "./describe-error";

test.each([
  [new FsRequestError("Forbidden", 403), "You do not have access", undefined],
  [
    new FsRequestError("Reading file.owner needs a permission", 403),
    "You do not have access",
    "Reading file.owner needs a permission",
  ],
  [new FsRequestError("no entities found", 404), "Record not found", undefined],
  [new TypeError("Failed to fetch"), "Cannot reach the server", undefined],
  [new SearchParamError("[{...}]"), "This address is not complete", undefined],
  [new Error("boom"), "Something went wrong", "boom"],
])("explains %s", (error, title, detail) => {
  const description = describeError(error);
  expect(description.title).toBe(title);
  expect(description.detail).toBe(detail);
});
