import { dequal } from "dequal";

/**
 * The part of a form that an update has to send: the primary key and every value
 * that differs from the loaded record. A field nobody touched is left out, so it
 * can neither be rounded nor put back over a newer value on the server.
 */
export const changedValues = <T extends Record<string, unknown>>(
  values: T,
  loaded: Record<string, unknown>,
  primaryField: string,
): Partial<T> =>
  Object.fromEntries(
    Object.entries(values).filter(
      ([name, value]) => name === primaryField || !dequal(value, loaded[name]),
    ),
  ) as Partial<T>;
