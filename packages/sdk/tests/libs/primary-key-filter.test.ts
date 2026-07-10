import { describe, expect, it } from "vitest";

import { createPrimaryKeyFilter } from "../../src/helpers";

describe("createPrimaryKeyFilter", () => {
  it("matches numeric primary keys", () => {
    expect(createPrimaryKeyFilter("id", [1, 2, 3])).toEqual({
      id: { $in: [1, 2, 3] },
    });
  });

  it("matches string primary keys such as a natural key", () => {
    expect(createPrimaryKeyFilter("country_code", ["vn", "us"])).toEqual({
      country_code: { $in: ["vn", "us"] },
    });
  });

  it("honours a non-default primary field name", () => {
    expect(createPrimaryKeyFilter("uuid", ["a-b-c"])).toEqual({
      uuid: { $in: ["a-b-c"] },
    });
  });

  it("never widens to every record when the selection is empty", () => {
    expect(createPrimaryKeyFilter("id", [])).toEqual({ id: { $in: [] } });
  });
});
