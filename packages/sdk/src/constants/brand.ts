import type { Brand } from "../types/app";

// Fallback brand used when a deployment does not override branding via env.
// All non-name fields are empty by design: an empty logo/favicon lets the dash
// render its built-in FastSchema icon, and an empty description lets the sidebar
// fall back to the app version (its default before branding existed).
export const DEFAULT_BRAND: Brand = {
  name: "FastSchema",
  description: "",
  logo: "",
  favicon: "",
};
