import type { Entity, FieldRelation } from "fastschema";

export type RelationUpdate = {
  operation: "$add" | "$clear";
  items: Entity[];
};

/**
 * The update that takes back an attach or a detach, or undefined if it is not
 * known. To attach a record to a relation in which it can have only one partner
 * takes it away from its former partner, and nothing here knows which one.
 */
export const undoOf = (
  action: "attach" | "detach",
  items: Entity[],
  relation: FieldRelation,
  connectedBefore: Entity[],
): RelationUpdate | undefined => {
  if (action === "detach") return { operation: "$add", items };
  if (relation.type === "m2m") return { operation: "$clear", items };
  if (relation.type === "o2m" && !relation.owner) {
    return connectedBefore.length > 0
      ? { operation: "$add", items: connectedBefore }
      : { operation: "$clear", items };
  }
  return undefined;
};
