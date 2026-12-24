import { describe, expect, test } from "vitest";

import {
  buildEdges,
  computeBoundingBox,
  findConnectedComponents,
  translateNodes,
  updateEdgesForMovedNode,
} from "./graph-utils";
import { NODE_WIDTH } from "./constants";

import type { SchemaNodeData } from "./types";
import type { SchemaDefinition } from "fastschema";
import type { Node } from "reactflow";

type RelationOpts = { type?: string; owner?: boolean; targetField?: string };

const relField = (name: string, target: string, opts: RelationOpts = {}) => ({
  name,
  type: "relation",
  relation: {
    schema: target,
    field: opts.targetField ?? name,
    type: opts.type ?? "o2m",
    owner: opts.owner,
  },
});

const schema = (name: string, fields: unknown[] = []): SchemaDefinition =>
  ({ name, fields }) as unknown as SchemaDefinition;

const node = (
  id: string,
  x: number,
  y: number,
  fieldCount = 0,
): Node<SchemaNodeData> =>
  ({
    id,
    type: "schemaNode",
    position: { x, y },
    data: {
      schema: schema(id, Array.from({ length: fieldCount })),
    },
  }) as unknown as Node<SchemaNodeData>;

describe("findConnectedComponents", () => {
  test("treats schemas with no relations as orphans", () => {
    const { components, orphans } = findConnectedComponents([
      schema("a"),
      schema("b"),
    ]);
    expect(components).toHaveLength(0);
    expect(
      orphans.map((s) => s.name).sort((a, b) => a.localeCompare(b)),
    ).toEqual(["a", "b"]);
  });

  test("groups transitively related schemas into one component", () => {
    const a = schema("a", [relField("b_ref", "b")]);
    const b = schema("b", [relField("c_ref", "c")]);
    const c = schema("c");
    const { components, orphans } = findConnectedComponents([a, b, c]);

    expect(orphans).toHaveLength(0);
    expect(components).toHaveLength(1);
    expect(
      components[0].map((s) => s.name).sort((x, y) => x.localeCompare(y)),
    ).toEqual(["a", "b", "c"]);
  });

  test("separates disjoint relation graphs into distinct components", () => {
    const a = schema("a", [relField("b_ref", "b")]);
    const b = schema("b");
    const x = schema("x", [relField("y_ref", "y")]);
    const y = schema("y");
    const { components } = findConnectedComponents([a, b, x, y]);
    expect(components).toHaveLength(2);
  });

  test("ignores relations pointing at schemas outside the input set", () => {
    const a = schema("a", [relField("ghost_ref", "ghost")]);
    const { components, orphans } = findConnectedComponents([a]);
    expect(components).toHaveLength(0);
    expect(orphans.map((s) => s.name)).toEqual(["a"]);
  });

  test("sorts components largest-first", () => {
    const big = [
      schema("a", [relField("b_ref", "b")]),
      schema("b", [relField("c_ref", "c")]),
      schema("c"),
    ];
    const small = [schema("x", [relField("y_ref", "y")]), schema("y")];
    const { components } = findConnectedComponents([...small, ...big]);
    expect(components[0].length).toBeGreaterThanOrEqual(components[1].length);
  });
});

describe("computeBoundingBox", () => {
  test("returns a zero box for an empty node set", () => {
    expect(computeBoundingBox([])).toEqual({
      minX: 0,
      minY: 0,
      maxX: 0,
      maxY: 0,
      width: 0,
      height: 0,
    });
  });

  test("spans node positions accounting for node width", () => {
    const bb = computeBoundingBox([node("a", 0, 0), node("b", 100, 50)]);
    expect(bb.minX).toBe(0);
    expect(bb.minY).toBe(0);
    expect(bb.maxX).toBe(100 + NODE_WIDTH);
    expect(bb.width).toBe(100 + NODE_WIDTH);
  });
});

describe("translateNodes", () => {
  test("shifts the bounding-box origin to the given offset", () => {
    const nodes = [node("a", 10, 20), node("b", 40, 60)];
    translateNodes(nodes, 0, 0);
    const bb = computeBoundingBox(nodes);
    expect(bb.minX).toBe(0);
    expect(bb.minY).toBe(0);
  });
});

describe("buildEdges", () => {
  test("dedupes a reciprocal relation declared from both schemas", () => {
    // a.b_ref -> b.a_ref and b.a_ref -> a.b_ref describe the same edge.
    const a = schema("a", [relField("b_ref", "b", { targetField: "a_ref" })]);
    const b = schema("b", [relField("a_ref", "a", { targetField: "b_ref" })]);
    const nodes = [node("a", 0, 0), node("b", 400, 0)];
    const edges = buildEdges([a, b], nodes);
    expect(edges).toHaveLength(1);
  });

  test("creates one edge per distinct relation", () => {
    const a = schema("a", [relField("b_ref", "b")]);
    const nodes = [node("a", 0, 0), node("b", 400, 0)];
    expect(buildEdges([a, schema("b")], nodes)).toHaveLength(1);
  });

  test("selects handle sides based on relative node positions", () => {
    const a = schema("a", [relField("b_ref", "b")]);
    const nodes = [node("a", 0, 0), node("b", 400, 0)];
    const [edge] = buildEdges([a, schema("b")], nodes);
    expect(edge.sourceHandle).toBe("b_ref-right");
    expect(edge.targetHandle).toBe("b_ref-left");
  });

  test("skips relations whose endpoints have no node position", () => {
    const a = schema("a", [relField("b_ref", "b")]);
    const edges = buildEdges([a], [node("a", 0, 0)]);
    expect(edges).toHaveLength(0);
  });
});

describe("updateEdgesForMovedNode", () => {
  test("recomputes handles after a node moves to the other side", () => {
    const a = schema("a", [relField("b_ref", "b")]);
    const initial = buildEdges(
      [a, schema("b")],
      [node("a", 0, 0), node("b", 400, 0)],
    );
    const moved = updateEdgesForMovedNode(
      [node("a", 800, 0), node("b", 400, 0)],
      initial,
    );
    expect(moved[0].sourceHandle).toBe("b_ref-left");
    expect(moved[0].targetHandle).toBe("b_ref-right");
  });
});

describe("special relations", () => {
  const relation = (
    target: string,
    field: string,
    type: string,
    owner?: boolean,
  ) => ({
    schema: target,
    field,
    type,
    owner,
  });

  test("a relation to itself has one line that stays on the right side", () => {
    const page = schema("page", [
      {
        name: "parent",
        type: "relation",
        relation: relation("page", "children", "o2m"),
      },
      {
        name: "children",
        type: "relation",
        relation: relation("page", "parent", "o2m", true),
      },
    ]);
    const nodes = [node("page", 0, 0, 2)];
    const edges = buildEdges([page], nodes);
    expect(edges).toHaveLength(1);
    expect(edges[0]).toMatchObject({
      type: "selfRelation",
      sourceHandle: "parent-right",
      targetHandle: "children-right",
      label: "n:1",
    });
    // Nothing moved, so the same array comes back.
    expect(updateEdgesForMovedNode(nodes, edges)).toBe(edges);
  });

  test("a file field is a relation to the schema file", () => {
    const post = schema("post", [
      {
        name: "cover",
        type: "file",
        relation: relation("file", "post_cover", "o2m"),
      },
    ]);
    const file = schema("file", [
      {
        name: "post_cover",
        type: "relation",
        relation: relation("post", "cover", "o2m", true),
      },
    ]);
    const nodes = [node("post", 400, 0), node("file", 0, 0)];
    expect(findConnectedComponents([post, file]).orphans).toEqual([]);
    expect(buildEdges([file, post], nodes)).toMatchObject([
      {
        source: "file",
        target: "post",
        targetHandle: "cover-left",
        label: "1:n",
      },
    ]);
  });

  test("arrows point to the side with many records", () => {
    const [edge] = buildEdges(
      [
        schema("tag", [
          {
            name: "posts",
            type: "relation",
            relation: relation("post", "tags", "m2m", true),
          },
        ]),
        schema("post"),
      ],
      [node("tag", 0, 0), node("post", 400, 0)],
    );
    expect(edge.label).toBe("n:n");
    expect(edge.markerStart).toBeDefined();
    expect(edge.markerEnd).toBeDefined();
  });
});
