/**
 * The value of a JSON input while its text has no value that can be saved. A
 * class of its own, because every string is a valid JSON value.
 */
export class InvalidJson {
  constructor(
    readonly text: string,
    readonly message: string,
  ) {}
}

/**
 * JavaScript rounds integers beyond 2^53. Such a number was already rounded when
 * the response was parsed, so it must neither be shown as exact nor written back.
 */
export const isUnsafeNumber = (value: unknown): boolean =>
  typeof value === "number" &&
  (!Number.isFinite(value) ||
    (Number.isInteger(value) && !Number.isSafeInteger(value)));

export const hasUnsafeNumber = (value: unknown): boolean =>
  value !== null && typeof value === "object"
    ? Object.values(value).some(hasUnsafeNumber)
    : isUnsafeNumber(value);

export const parseJsonInput = (text: string): unknown => {
  if (text.trim() === "") return null;
  try {
    const value: unknown = JSON.parse(text);
    return hasUnsafeNumber(value)
      ? new InvalidJson(
          text,
          `Numbers above ${Number.MAX_SAFE_INTEGER} cannot be saved from here`,
        )
      : value;
  } catch {
    return new InvalidJson(text, "Invalid JSON format");
  }
};
