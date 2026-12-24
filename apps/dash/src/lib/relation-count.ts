import { RELATION_PREVIEW_LIMIT } from "fastschema/react";

/** A list loads only the first related records, so a full list can be longer. */
export const formatRelationCount = (records?: readonly unknown[]): string => {
  const count = records?.length ?? 0;
  return count >= RELATION_PREVIEW_LIMIT ? `${count}+` : String(count);
};
