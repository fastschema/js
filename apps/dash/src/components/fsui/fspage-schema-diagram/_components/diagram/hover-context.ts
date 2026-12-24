import { createContext, useContext } from "react";

import type { RelationEnds } from "./types";

export interface RelationHover {
  relation: RelationEnds | null;
  setRelation: (relation: RelationEnds | null) => void;
}

/** The relation under the pointer, shared by the lines and the fields. */
export const RelationHoverContext = createContext<RelationHover>({
  relation: null,
  setRelation: () => undefined,
});

export const useRelationHover = () => useContext(RelationHoverContext);

export const isSameRelation = (
  a: RelationEnds | null,
  b: RelationEnds,
): boolean => {
  if (!a) return false;
  const ends = (r: RelationEnds) => [
    `${r.source}.${r.sourceField}`,
    `${r.target}.${r.targetField}`,
  ];
  // A field on either end describes the same relation.
  const other = ends(b);
  return ends(a).every((end) => other.includes(end));
};
