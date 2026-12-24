import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, test } from "vitest";

import { badgeVariants } from "@/components/ui/badge";

type Rgb = [number, number, number];

const css = readFileSync(resolve(__dirname, "styles.css"), "utf8");

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** oklch to linear sRGB, with the matrices of the CSS Color 4 specification. */
const oklchToLinear = (l: number, c: number, h: number): Rgb => {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    clamp(4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z),
    clamp(-1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z),
    clamp(-0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z),
  ];
};

const encode = (v: number) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
const decode = (v: number) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;

/** A colour with opacity over an opaque one, as the browser paints it. */
const over = (front: Rgb, back: Rgb, alpha: number): Rgb =>
  front.map((value, i) =>
    decode(encode(value) * alpha + encode(back[i]) * (1 - alpha)),
  ) as Rgb;

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const contrast = (one: Rgb, two: Rgb) => {
  const [high, low] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
};

const readTokens = (selector: string): Record<string, Rgb> => {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("\n}", start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/g)].map(
      ([, name, l, c, h]) => [name, oklchToLinear(+l, +c, +h)],
    ),
  );
};

const light = readTokens(":root");
const themes = { light, dark: { ...light, ...readTokens(".dark") } };

describe.each(Object.entries(themes))("%s theme contrast", (_name, theme) => {
  // The components paint the focus ring at half opacity.
  test.each(["background", "card", "muted", "surface-header"])(
    "shows the focus ring on %s",
    (surface) => {
      const ring = over(theme.ring, theme[surface], 0.5);
      expect(contrast(ring, theme[surface])).toBeGreaterThanOrEqual(3);
    },
  );

  test("shows the focus ring in the sidebar", () => {
    expect(
      contrast(theme["sidebar-ring"], theme.sidebar),
    ).toBeGreaterThanOrEqual(3);
  });

  test.each([
    ["destructive", ["background", "card", "surface-header"]],
    ["muted-foreground", ["background", "card", "surface-header", "muted"]],
  ])("keeps %s text legible", (text, surfaces) => {
    for (const surface of surfaces) {
      expect(contrast(theme[text], theme[surface])).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test.each(Object.entries(themes))(
  "keeps the label of a success badge legible in the %s theme",
  (_name, theme) => {
    expect(badgeVariants({ variant: "success" })).toContain(
      "bg-success text-success-foreground",
    );
    expect(
      contrast(theme["success-foreground"], theme.success),
    ).toBeGreaterThanOrEqual(4.5);
  },
);

test("keeps the label of a destructive button legible", () => {
  const white: Rgb = [1, 1, 1];
  expect(contrast(white, light.destructive)).toBeGreaterThanOrEqual(4.5);
  // Dark mode dims the fill, see the destructive variant in ui/button.tsx.
  const { destructive, card } = themes.dark;
  for (const alpha of [0.6, 0.7]) {
    expect(
      contrast(white, over(destructive, card, alpha)),
    ).toBeGreaterThanOrEqual(4.5);
  }
});

describe("toast messages in the light theme", () => {
  const sonner = readFileSync(
    resolve(__dirname, "../node_modules/sonner/dist/styles.css"),
    "utf8",
  );
  const hsl = (source: string, name: string): Rgb => {
    const match = new RegExp(
      `--${name}: hsl\\((\\d+),? (\\d+)%,? (\\d+)%\\)`,
    ).exec(source);
    if (!match) throw new Error(`no colour ${name}`);
    const [h, s, l] = [+match[1], +match[2] / 100, +match[3] / 100];
    const channel = (n: number) => {
      const k = (n + h / 30) % 12;
      return decode(
        l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)),
      );
    };
    return [channel(0), channel(8), channel(4)];
  };

  test.each(["success", "info", "warning", "error"])(
    "%s is legible on its background",
    (kind) => {
      const text = luminance(hsl(css, `${kind}-text`));
      const back = luminance(hsl(sonner, `${kind}-bg`));
      expect((back + 0.05) / (text + 0.05)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
