import { describe, expect, test } from "vitest";

import {
  getPermissionRuleError,
  toPermissionPayload,
  toPermissionState,
  moveModifierToRule,
} from "./permission-value";

const stored = (value: string, modifier?: string | null) => ({
  resource: "api.content.tag.list",
  value,
  modifier,
});

describe("permission value", () => {
  test("reads allow, deny and a rule from the stored value", () => {
    expect(toPermissionState(stored("allow")).mode).toBe("allow");
    expect(toPermissionState(stored("deny")).mode).toBe("deny");
    expect(toPermissionState(stored("1 == 1"))).toMatchObject({
      mode: "rule",
      rule: "1 == 1",
    });
  });

  test("reads an empty stored value as deny, which is how the server runs it", () => {
    const state = toPermissionState(stored(""));
    expect(state.mode).toBe("deny");
    expect(toPermissionPayload(state).value).toBe("deny");
  });

  test("writes the rule to value and keeps the modifier unchanged", () => {
    const state = toPermissionState(stored("allow", "old text"));
    expect(
      toPermissionPayload({ ...state, mode: "rule", rule: " 1 == 2 " }),
    ).toEqual({
      resource: "api.content.tag.list",
      value: "1 == 2",
      modifier: "old text",
    });
  });

  test("keeps a modifier that the API returns as parsed JSON", () => {
    const state = toPermissionState(stored("allow", false as never));
    expect(toPermissionPayload(state).modifier).toBe("false");
  });

  test("moves the modifier to the rule only on request", () => {
    const state = toPermissionState(stored("allow", "1 == 2"));
    expect(state).toMatchObject({ mode: "allow", rule: "" });
    expect(toPermissionPayload(moveModifierToRule(state))).toEqual({
      resource: "api.content.tag.list",
      value: "1 == 2",
      modifier: null,
    });
  });

  test("refuses a rule that the server would store as allow", () => {
    const rule = (text: string) =>
      getPermissionRuleError({
        ...toPermissionState(stored("allow")),
        mode: "rule",
        rule: text,
      });
    expect(rule("")).toBeDefined();
    expect(rule("  ")).toBeDefined();
    expect(rule("allow")).toBeDefined();
    expect(rule("deny")).toBeDefined();
    expect(rule("true")).toBeUndefined();
    expect(getPermissionRuleError(toPermissionState(stored("allow")))).toBe(
      undefined,
    );
  });
});
