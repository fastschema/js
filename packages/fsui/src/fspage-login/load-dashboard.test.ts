import { FsRequestError } from "fastschema";
import { expect, test } from "vitest";

import { loadDashboard, NoDashboardAccessError } from "./load-dashboard";

const failWith = (error: Error) =>
  loadDashboard({ sync: () => Promise.reject(error) });

test("a refused configuration is not a failed login", async () => {
  expect.hasAssertions();
  await expect(failWith(new FsRequestError("Forbidden", 403))).rejects.toThrow(
    NoDashboardAccessError,
  );
});

test("other errors stay as they are", async () => {
  expect.hasAssertions();
  const error = new FsRequestError("boom", 500);
  await expect(failWith(error)).rejects.toBe(error);
});
