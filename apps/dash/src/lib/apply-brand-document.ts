import { sanitizeSvg } from "@/components/fsui/fscommon";

import type { Brand } from "fastschema";

// Resolves a favicon string into an <link href> value. URLs/data-URIs pass
// through; inline SVG is sanitized then encoded as a data-URI. Empty returns
// undefined so the static index.html favicon is kept.
const resolveFavicon = (favicon?: string): string | undefined => {
  const value = favicon?.trim();
  if (!value) return undefined;

  if (/^(data:|https?:\/\/|\/)/i.test(value)) return value;

  if (value.startsWith("<svg")) {
    const clean = sanitizeSvg(value);
    if (!clean) return undefined;
    return `data:image/svg+xml,${encodeURIComponent(clean)}`;
  }

  return undefined;
};

// Applies the loaded brand to the document head. Runs client-side after the
// brand is fetched, so the static index.html values flash briefly first (FOUC)
// before being replaced. No-ops for any brand field left empty.
export const applyBrandDocument = (brand?: Brand) => {
  if (typeof document === "undefined" || !brand) return;

  if (brand.name) {
    document.title = brand.name;
  }

  const faviconHref = resolveFavicon(brand.favicon);
  if (faviconHref) {
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = faviconHref;
  }

  if (brand.description) {
    let meta = document.querySelector<HTMLMetaElement>(
      "meta[name='description']",
    );
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    meta.content = brand.description;
  }
};
