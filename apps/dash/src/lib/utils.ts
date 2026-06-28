import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const schemaError = (schemaName: string, error?: Error) => {
  return error || new Error(`Schema not found: ${schemaName ?? "unknown"}`);
};

// Matches a canonical UUID (any version), used to decide when an id should be
// compacted for display.
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string): boolean => UUID_RE.test(value);

// Middle-truncate keeps the recognizable head and the distinguishing tail.
// A trailing ellipsis would hide the unique part of time-ordered UUIDv7, whose
// leading characters encode a shared timestamp.
export const shortenUuid = (value: string): string =>
  value.length > 12 ? `${value.slice(0, 5)}..${value.slice(-5)}` : value;

// Compacts a value only when it is a UUID; leaves human-readable labels intact
// (those rely on CSS truncation instead).
export const shortenIfUuid = (value: string): string =>
  isUuid(value) ? shortenUuid(value) : value;
