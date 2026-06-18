import { describe, expect, it } from "vitest";

import { getLayoutedElements } from "./dagre-layout";

import type { SchemaDefinition } from "fastschema";

const relField = (name: string, target: string) => ({
  name,
  type: "relation",
  relation: { schema: target, field: name, type: "o2m", owner: true },
});

const schema = (name: string, fields: unknown[] = []): SchemaDefinition =>
  ({ name, fields }) as unknown as SchemaDefinition;

describe("getLayoutedElements", () => {
  it("returns empty layout for no schemas", () => {
    expect(getLayoutedElements([])).toEqual({ nodes: [], edges: [] });
  });

  it("produces one node per schema with assigned positions", () => {
    const schemas = [schema("a", [relField("b_ref", "b")]), schema("b")];
    const { nodes } = getLayoutedElements(schemas);

    expect(nodes.map((n) => n.id).sort()).toEqual(["a", "b"]);
    for (const n of nodes) {
      expect(Number.isFinite(n.position.x)).toBe(true);
      expect(Number.isFinite(n.position.y)).toBe(true);
    }
  });

  it("builds edges for related schemas", () => {
    const schemas = [schema("a", [relField("b_ref", "b")]), schema("b")];
    const { edges } = getLayoutedElements(schemas);
    expect(edges).toHaveLength(1);
    expect(edges[0].source).toBe("a");
    expect(edges[0].target).toBe("b");
  });

  it("lays out orphan schemas alongside connected ones without edges", () => {
    const schemas = [
      schema("a", [relField("b_ref", "b")]),
      schema("b"),
      schema("orphan"),
    ];
    const { nodes, edges } = getLayoutedElements(schemas);
    expect(nodes.map((n) => n.id).sort()).toEqual(["a", "b", "orphan"]);
    expect(edges).toHaveLength(1);
  });

  it("respects the requested layout direction without dropping nodes", () => {
    const schemas = [schema("a", [relField("b_ref", "b")]), schema("b")];
    expect(getLayoutedElements(schemas, "TB").nodes).toHaveLength(2);
    expect(getLayoutedElements(schemas, "LR").nodes).toHaveLength(2);
  });
});
