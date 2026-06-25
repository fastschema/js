import { describe, expect, test } from "vitest";

import { buildContentMenuItems } from "./content-menu-grouping";

import type { SchemaDefinition } from "fastschema";

const schema = (
  name: string,
  flags: Partial<Pick<SchemaDefinition, "is_junction_schema">> = {},
): SchemaDefinition =>
  ({ name, ...flags }) as SchemaDefinition;

describe("buildContentMenuItems", () => {
  test("groups schemas sharing a leading word into a collapsible node", () => {
    const items = buildContentMenuItems([
      schema("order"),
      schema("order_address"),
      schema("order_cart"),
    ]);

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ title: "Order" });
    // Group node has no url -> renders as a toggle, not a link.
    expect(items[0].url).toBeUndefined();
    expect(items[0].items).toEqual([
      { title: "Order", url: "/content/order" },
      { title: "Order Address", url: "/content/order_address" },
      { title: "Order Cart", url: "/content/order_cart" },
    ]);
  });

  test("keeps single-prefix schemas flat (below group threshold)", () => {
    const items = buildContentMenuItems([schema("product")]);

    expect(items).toEqual([{ title: "Product", url: "/content/product" }]);
  });

  test("wraps a group at exactly two members (threshold = 2)", () => {
    const items = buildContentMenuItems([
      schema("price"),
      schema("price_list"),
    ]);

    expect(items).toHaveLength(1);
    expect(items[0].title).toBe("Price");
    expect(items[0].items).toHaveLength(2);
  });

  test("excludes junction and core schemas, never hides others", () => {
    const items = buildContentMenuItems([
      schema("order"),
      schema("order_line_item_tax_line", { is_junction_schema: true }),
      schema("user"),
      schema("role"),
      schema("permission"),
      schema("file"),
      schema("product"),
    ]);

    const titles = items.map((i) => i.title);
    expect(titles).toContain("Order");
    expect(titles).toContain("Product");
    expect(titles).not.toContain("User");
    // Junction schema dropped entirely.
    expect(JSON.stringify(items)).not.toContain("tax_line");
  });

  test("sorts top-level groups and leaves alphabetically", () => {
    const items = buildContentMenuItems([
      schema("price_set"),
      schema("price"),
      schema("order"),
      schema("order_address"),
    ]);

    expect(items.map((i) => i.title)).toEqual(["Order", "Price"]);
    expect(items[1].items?.map((i) => i.title)).toEqual(["Price", "Price Set"]);
  });
});
