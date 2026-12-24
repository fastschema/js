/**
 * @vitest-environment happy-dom
 */
import Cookies from "js-cookie";
import { afterEach, expect, it, vi } from "vitest";

import { BrowserStore } from "src/auth/browser";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each([
  ["https:", true],
  ["http:", false],
])("sets the cookies on %s with secure = %s", async (protocol, secure) => {
  const set = vi.spyOn(Cookies, "set");
  vi.stubGlobal("location", { protocol });
  const store = new BrowserStore("token");
  await store.setToken("a");
  await store.setRefreshToken("b");
  expect(set).toHaveBeenCalledTimes(2);
  for (const [, , attributes] of set.mock.calls) {
    expect(attributes).toMatchObject({ secure, sameSite: "lax" });
  }
});
