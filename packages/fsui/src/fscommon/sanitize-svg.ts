// Lightweight SVG sanitizer for inline brand logo/favicon strings.
//
// Brand assets come from deployment env (admin-controlled), so this is
// defense-in-depth rather than an untrusted-input boundary. It strips the
// script/event-handler/external-reference vectors that would let a crafted SVG
// run code or phone home, then returns clean markup for inline rendering or a
// data-URI favicon.

const DANGEROUS_TAGS = [
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  // <style> can pull off-origin assets via @import / url(); SMIL animation
  // elements can retarget href to javascript: at runtime.
  "style",
  "animate",
  "animatetransform",
  "animatemotion",
  "set",
];

// href/xlink:href/src values we refuse inside inline SVG: script execution,
// off-origin fetches, and embedded data payloads. Internal fragment refs
// (e.g. url(#gradient)) stay allowed. Compared against a value with all
// whitespace removed, since browsers strip tabs/newlines before resolving a
// scheme (so "jav\tascript:" would otherwise slip through).
const UNSAFE_URI = /^(javascript:|data:|https?:|\/\/)/i;

const sanitizeElement = (el: Element) => {
  for (const child of Array.from(el.children)) {
    if (DANGEROUS_TAGS.includes(child.tagName.toLowerCase())) {
      child.remove();
      continue;
    }
    sanitizeElement(child);
  }

  for (const attr of Array.from(el.attributes)) {
    const name = attr.name.toLowerCase();
    if (name.startsWith("on")) {
      el.removeAttribute(attr.name);
      continue;
    }
    if (
      (name === "href" || name === "xlink:href" || name === "src") &&
      UNSAFE_URI.test(attr.value.replace(/\s+/g, ""))
    ) {
      el.removeAttribute(attr.name);
    }
  }
};

export const sanitizeSvg = (svg: string): string => {
  if (typeof DOMParser === "undefined") {
    // No DOM available (SSR/tests): fall back to blunt regex stripping. This
    // branch never executes where scripts can run, so an approximate strip is
    // acceptable.
    return svg
      .replace(
        /<\s*(script|style|foreignObject|iframe|object|embed)[\s\S]*?<\s*\/\s*\1\s*>/gi,
        "",
      )
      .replace(
        /<\s*(animate|animateTransform|animateMotion|set)\b[\s\S]*?(\/>|<\s*\/\s*\1\s*>)/gi,
        "",
      )
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  }

  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const root = doc.querySelector("svg");
  if (!root || doc.querySelector("parsererror")) {
    return "";
  }
  sanitizeElement(root);
  return root.outerHTML;
};
