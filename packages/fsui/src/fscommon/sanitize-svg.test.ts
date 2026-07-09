/**
 * @vitest-environment jsdom
 */
import { describe, expect, test } from "vitest";

import { sanitizeSvg } from "./sanitize-svg";

describe("sanitizeSvg", () => {
  test("keeps a clean SVG and its internal fragment refs", () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg"><rect fill="url(#g)"/></svg>';
    const out = sanitizeSvg(svg);
    expect(out).toContain("<rect");
    expect(out).toContain("url(#g)");
  });

  test("strips <script>", () => {
    const out = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect/></svg>',
    );
    expect(out).not.toContain("<script");
    expect(out).toContain("<rect");
  });

  test("strips event-handler attributes", () => {
    const out = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><rect onload="alert(1)"/></svg>',
    );
    expect(out.toLowerCase()).not.toContain("onload");
  });

  test("strips <style> (off-origin @import/url vector)", () => {
    const out = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url(https://evil.example)</style><rect/></svg>',
    );
    expect(out.toLowerCase()).not.toContain("<style");
    expect(out).not.toContain("evil.example");
  });

  test("strips SMIL animation elements", () => {
    const out = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><a><animate attributeName="href" to="javascript:alert(1)"/></a></svg>',
    );
    expect(out.toLowerCase()).not.toContain("<animate");
    expect(out).not.toContain("javascript:");
  });

  test("strips javascript: href even with whitespace inside the scheme", () => {
    const out = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><a href="jav\tascript:alert(1)"><rect/></a></svg>',
    );
    expect(out.toLowerCase()).not.toContain("ascript:alert");
  });

  test("returns empty string for non-SVG / malformed input", () => {
    expect(sanitizeSvg("<div>not svg</div>")).toBe("");
  });
});
