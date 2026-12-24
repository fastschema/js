import type { Permission } from "fastschema";

export type PermissionMode = "allow" | "deny" | "rule";

/** A permission as the form edits it: the stored value split in mode and rule. */
export interface PermissionState {
  resource: string;
  mode: PermissionMode;
  rule: string;
  modifier?: string | null;
}

type StoredPermission = Pick<Permission, "resource" | "value"> & {
  modifier?: unknown;
};

const toModifierText = (modifier: unknown): string | null | undefined =>
  modifier === null || modifier === undefined || typeof modifier === "string"
    ? modifier
    : JSON.stringify(modifier);

export const toPermissionState = ({
  resource,
  value,
  modifier,
}: StoredPermission): PermissionState => {
  const stored = value?.trim() ?? "";
  const state = { resource, rule: "", modifier: toModifierText(modifier) };
  if (stored === "allow") return { ...state, mode: "allow" };
  // The server denies on an empty value but stores "allow" when it gets one
  // back, so an unchanged save must not send it as empty.
  if (stored === "" || stored === "deny") return { ...state, mode: "deny" };
  return { ...state, mode: "rule", rule: stored };
};

export const toPermissionPayload = ({
  resource,
  mode,
  rule,
  modifier,
}: PermissionState) => ({
  resource,
  value: mode === "rule" ? rule.trim() : mode,
  modifier,
});

/** The modifier was never evaluated by the server; only `value` is. */
export const moveModifierToRule = (
  permission: PermissionState,
): PermissionState => ({
  ...permission,
  mode: "rule",
  rule: permission.modifier?.trim() ?? "",
  modifier: null,
});

export const getPermissionRuleError = ({
  mode,
  rule,
}: PermissionState): string | undefined => {
  if (mode !== "rule") return undefined;
  const text = rule.trim();
  if (text === "") return "Enter a rule, or choose Allow or Deny.";
  if (text === "allow" || text === "deny") {
    return `Choose ${text === "allow" ? "Allow" : "Deny"} above instead of entering it as a rule.`;
  }
  return undefined;
};
