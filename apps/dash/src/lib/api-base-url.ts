// The dash SPA is embedded in and served by the fastschema Go binary, so the
// API always shares the page's origin. Resolving the base URL at runtime from
// window.location.origin lets a single build run on any deploy domain, instead
// of baking a fixed host into the bundle at build time (import.meta.env values
// are inlined by Vite when the bundle is built, so a baked host would follow
// the binary onto every deployment).
//
// Set VITE_BASE_API_URL only when the API lives on a different host/port than
// the page serving the dash, e.g. running the dash dev server against a remote
// API. Local `pnpm dev` does not need it: the Vite dev server proxies /api to
// the backend (see vite.config.ts), so the same-origin default just works.
//
// The value is the app origin (without the /api suffix); the SDK appends the
// API base name itself.
export const appBaseUrl =
  import.meta.env.VITE_BASE_API_URL || window.location.origin;
