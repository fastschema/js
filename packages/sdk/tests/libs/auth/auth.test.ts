import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DefaultAuthStore, Auth, FsRequest } from "src";
import { clearCookies } from "tests/utils";

// Integration suite: exercises a live FastSchema backend on :8000. Skipped by
// default; run with RUN_INTEGRATION=1 against a running server.
const integration = describe.skipIf(!process.env.RUN_INTEGRATION);

const createAuthTest = () => {
  const store = new DefaultAuthStore();
  const request = new FsRequest("http://127.0.0.1:8000", {
    getAuthToken: () => store.getToken(),
  });
  const auth = new Auth(store, request);
  return auth;
};

beforeEach(clearCookies);
afterEach(clearCookies);

integration("Auth tests", async () => {
  it("should login fail", async () => {
    const auth = createAuthTest();
    try {
      await auth.login("local", { login: "test", password: "test" });
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
    }
  });

  it("should login success", async () => {
    // test login success
    const auth = createAuthTest();
    const authData = await auth.login("local", {
      login: "admin",
      password: "123",
    });
    expect(authData).toBeDefined();
    expect(await auth.data()).toEqual(authData);

    const me = await auth.me();
    expect(me).toBeDefined();
    expect(me.id).toEqual(1);

    // test useToken
    const authWithToken = createAuthTest();

    // invalid token
    try {
      authWithToken.useToken("invalid token");
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
    }

    // valid token
    authWithToken.useToken(authData.token);
    expect(authData).toMatchObject((await authWithToken.data()) ?? {});
  });
});
