import { afterEach, describe, expect, it, vi } from "vitest";

import {
  checkFieldRules,
  createRootZodSchema,
  fieldDefinitionSchema,
  FsRequest,
  getInvalidFields,
  usedRules,
  type FieldDefinition,
  type FieldValidation,
  type SchemaDefinition,
} from "src/index";

import { matchesPattern } from "src/form/pattern";

const field = (
  validation: FieldValidation,
  type: FieldDefinition["type"] = "string",
): FieldDefinition => ({ type, name: "title", label: "Title", validation });

const brokenRules = (definition: FieldDefinition, value: unknown) =>
  checkFieldRules(definition, value).map(({ rule }) => rule);

describe("checkFieldRules", () => {
  it.each<[FieldValidation, unknown, string[]]>([
    [{ min_length: 3 }, "ab", ["min_length"]],
    [{ min_length: 3 }, "", ["min_length"]],
    [{ min_length: 3 }, "abc", []],
    [{ max_length: 3 }, "\u{1F44D}\u{1F44D}\u{1F44D}", []],
    [{ max_length: 3 }, "\u{1F44D}\u{1F44D}\u{1F44D}\u{1F44D}", ["max_length"]],
    [{ max_length: 1 }, "e\u0301", ["max_length"]],
    [{ not_empty: true, min_length: 3 }, " \u3000\u0085", ["not_empty"]],
    // The server does not see the byte order mark as white space.
    [{ not_empty: true }, "\uFEFF", []],
    [
      { pattern: "^[a-z-]+$", max_length: 3 },
      "ABCD",
      ["max_length", "pattern"],
    ],
    [{ pattern: "b" }, "abc", []],
    [{ min_length: 3 }, null, []],
    [{ min_length: 3 }, undefined, []],
    [{ min_length: 3 }, ["abc", "a", "b", null], ["min_length"]],
    [{ min_length: null, pattern: "" }, "", []],
  ])("checks %j with %j", (validation, value, rules) => {
    expect(brokenRules(field(validation), value)).toEqual(rules);
  });

  it.each<[FieldValidation, unknown, string[]]>([
    [{ min: 0 }, -1, ["min"]],
    [{ min: 0, max: 10.5 }, 10.5, []],
    [{ max: 10.5 }, 10.6, ["max"]],
    // JavaScript rounds these, only the server can compare them.
    [{ max: 2 ** 60 }, 2 ** 53 - 1, []],
    [{ max: 5 }, 2 ** 60, []],
  ])("checks the number rules %j with %j", (validation, value, rules) => {
    expect(brokenRules(field(validation, "float64"), value)).toEqual(rules);
  });

  it("has the messages of the server", () => {
    const messages = (validation: FieldValidation, value: unknown) =>
      checkFieldRules(
        field(validation, typeof value === "number" ? "int" : "string"),
        value,
      ).map(({ message }) => message);
    expect(messages({ min_length: 2 }, "a")).toEqual([
      "Title must have at least 2 characters",
    ]);
    expect(messages({ max_length: 1, pattern: "x" }, "ab")).toEqual([
      "Title must have at most 1 character",
      "Title does not have the expected format",
    ]);
    expect(messages({ pattern: "x", message: "Use x" }, "a")).toEqual([
      "Use x",
    ]);
    expect(messages({ not_empty: true }, " ")).toEqual([
      "Title must not be empty",
    ]);
    expect(messages({ min: 0 }, -1)).toEqual(["Title must be at least 0"]);
    expect(messages({ max: 0 }, 1)).toEqual(["Title must be at most 0"]);
  });
});

describe("matchesPattern", () => {
  it.each<[string, string, boolean | undefined]>([
    ["^[a-z0-9]+(-[a-z0-9]+)*$", "a-slug-1", true],
    ["^[a-z0-9]+(-[a-z0-9]+)*$", "a--b", false],
    ["b+", "abc", true],
    ["^(?:cat|dog)s?$", "dogs", true],
    ["^(?:cat|dog)s?$", "birds", false],
    [String.raw`^\d{2,4}$`, "12345", false],
    [String.raw`^\d{2,}$`, "12345", true],
    ["^a{2}$", "aa", true],
    ["^(a*)*$", "aab", false],
    ["^.$", "\u{1F44D}", true],
    ["^.$", "\n", false],
    ["^.$", "\u2028", true],
    [String.raw`^\S+$`, "a\u00A0b", true],
    [String.raw`^[\s]$`, "\u00A0", false],
    [String.raw`\bcat\b`, "a cat.", true],
    [String.raw`\bcat\b`, "concat", false],
    [String.raw`^\p{L}+$`, "\u0110\u1ED9i", true],
    [String.raw`^[\w.+-]+@[\w-]+\.[\w.]+$`, "me@site.local", true],
    [String.raw`^\x41|$`, "", true],
    ["", "", true],
    ["^a|b$", "xb", true],
    // Only the server knows these.
    ["(?i)abc", "ABC", undefined],
    ["(?P<name>a)", "a", undefined],
    [String.raw`\pL`, "a", undefined],
    ["[[:alpha:]]", "a", undefined],
    [String.raw`[^\S]`, " ", undefined],
    ["(?=a)", "a", undefined],
    ["(", "a", undefined],
  ])("%s with %j is %s", (pattern, text, expected) => {
    expect(matchesPattern(pattern, text)).toBe(expected);
  });

  it("does not stop the page", () => {
    const start = performance.now();
    expect(matchesPattern("^(a+)+$", "a".repeat(5000) + "!")).toBe(false);
    expect(matchesPattern("^(a|a)*$", "a".repeat(5000) + "!")).toBe(false);
    // Too much work is left to the server.
    matchesPattern("(x?){900}y", "x".repeat(100_000));
    expect(performance.now() - start).toBeLessThan(3000);
  });
});

describe("rules of a field definition", () => {
  const messages = (definition: FieldDefinition) =>
    (fieldDefinitionSchema.safeParse(definition).error?.issues ?? []).map(
      ({ path, message }) => [path.join("."), message],
    );

  it("accepts rules that can be used", () => {
    expect(
      messages(field({ min_length: 1, max_length: 1, pattern: "(" })),
    ).toEqual([]);
    expect(messages(field({ min: -1, max: 0.5 }, "float32"))).toEqual([]);
    // They do not fit, so they are not sent.
    expect(messages(field({ min_length: 9, max_length: 1 }, "int"))).toEqual(
      [],
    );
  });

  it("names the rule that is wrong", () => {
    expect(messages(field({ min_length: 1.5 }))).toEqual([
      [
        "validation.min_length",
        "Minimum length must be a whole number of 0 or more",
      ],
    ]);
    expect(messages(field({ min_length: 2, max_length: 1 }))).toEqual([
      [
        "validation.max_length",
        "Maximum length must not be less than the minimum length",
      ],
    ]);
    expect(messages(field({ min: 2, max: 1 }, "int"))[0][0]).toBe(
      "validation.max",
    );
  });

  it("says how to keep a bound that the browser rounds", () => {
    for (const max of [2 ** 60, -(2 ** 60)]) {
      expect(messages(field({ max }, "int64"))).toEqual([
        [
          "validation.max",
          "Maximum: integers beyond 9007199254740991 are rounded in the browser. To keep this one, change the schema in its file or with the API. To save it here, use a smaller number",
        ],
      ]);
    }
    expect(messages(field({ pattern: "\u00E9".repeat(501) }))[0][0]).toBe(
      "validation.pattern",
    );
  });

  it.each([2 ** 53, 1e16, -1e18, 1e300])(
    "accepts the bound %d of a float field",
    (bound) => {
      // Every large float is an integer, but none of its digits are lost.
      for (const type of ["float32", "float64"] as const) {
        expect(messages(field({ min: bound }, type))).toEqual([]);
        expect(messages(field({ max: bound }, type))).toEqual([]);
      }
      for (const type of ["int", "int64", "uint64"] as const) {
        expect(messages(field({ max: bound }, type))).toHaveLength(1);
      }
    },
  );

  it("keeps only the rules that are set and fit the type", () => {
    const all: FieldValidation = {
      min_length: 0,
      max_length: null,
      min: 0,
      not_empty: false,
      pattern: "",
      message: "Text",
    };
    expect(usedRules(field(all))).toEqual({ min_length: 0 });
    expect(usedRules(field(all, "uint8"))).toEqual({ min: 0 });
    expect(usedRules(field(all, "bool"))).toBeUndefined();
  });
});

describe("createRootZodSchema", () => {
  const schemaDef = (definition: Partial<FieldDefinition>) =>
    ({
      name: "post",
      fields: [{ ...field({ min_length: 3 }), ...definition }],
    }) as SchemaDefinition;
  const messages = (
    definition: Partial<FieldDefinition>,
    title: unknown,
    loadedValues?: Record<string, unknown>,
  ) =>
    createRootZodSchema(schemaDef(definition), { loadedValues })
      .safeParse({ title })
      .error?.issues.map(({ message }) => message) ?? [];
  const tooShort = "Title must have at least 3 characters";

  it("checks the rules", () => {
    expect(messages({}, "ab")).toEqual([tooShort]);
    expect(messages({}, "abc")).toEqual([]);
    expect(messages({}, "")).toEqual(["This field is required"]);
    expect(messages({ optional: true }, "")).toEqual([tooShort]);
    expect(messages({ optional: true }, null)).toEqual([]);
    expect(messages({ type: "int", validation: { max: 1 } }, 2)).toEqual([
      "Title must be at most 1",
    ]);
  });

  it("does not check a value that an update does not send", () => {
    expect(messages({}, "ab", { title: "ab" })).toEqual([]);
    expect(messages({}, "a", { title: "ab" })).toEqual([tooShort]);
  });
});

describe("the error of the server", () => {
  afterEach(() => vi.unstubAllGlobals());

  const failWith = async (error: unknown) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () => new Response(JSON.stringify({ error }), { status: 422 }),
      ),
    );
    const request = new FsRequest("https://example.local", {
      getAuthToken: async () => "",
    });
    return request
      .post("/content/post", { data: {} })
      .catch((error_) => error_);
  };

  it("has the code and the fields", async () => {
    const fields = [
      {
        field: "title",
        rule: "max_length",
        message: "Title must have at most 80 characters",
        params: { max_length: 80 },
      },
    ];
    const error = await failWith({
      code: "VALIDATION_FAILED",
      message: "Title must have at most 80 characters",
      data: { fields },
    });
    expect(error).toMatchObject({
      status: 422,
      code: "VALIDATION_FAILED",
      message: "Title must have at most 80 characters",
    });
    expect(getInvalidFields(error)).toEqual(fields);
  });

  it("has no fields for another reason", async () => {
    expect(
      getInvalidFields(
        await failWith({ code: "422", message: "No", data: {} }),
      ),
    ).toEqual([]);
    expect(getInvalidFields(await failWith("No"))).toEqual([]);
    expect(getInvalidFields(new Error("No"))).toEqual([]);
    expect(getInvalidFields(undefined)).toEqual([]);
  });
});
