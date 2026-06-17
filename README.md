# FastSchema JS

The JavaScript / TypeScript side of [FastSchema](https://github.com/fastschema/fastschema) - the admin dashboard, the `fsUI` component registry, and the JS client/SDK, in one Turborepo + pnpm monorepo.

This is the `js` member of FastSchema's per-language client family (future siblings: `fastschema/flutter`, `fastschema/php`, `fastschema/rust`, …). Each repo holds everything for one language; the `js` repo carries extra web-only artifacts (dashboard, component registry) because those exist only on the web platform.

## What's inside

| Path | Package | Description |
|------|---------|-------------|
| `apps/dash` | `dash` | Admin dashboard app |
| `packages/sdk` | [`fastschema`](https://www.npmjs.com/package/fastschema) | JS/TS client SDK (REST + realtime + React bindings via `fastschema/react`) |
| `packages/fsui` | `@fastschema/fsui` | `fsUI` - shadcn-style component registry (distributed as a registry, served as static JSON) |
| `packages/eslint-config` | `@fastschema/eslint-config` | Shared ESLint config |

> Note: the repo is named `js`; the SDK keeps its published npm name `fastschema` (the two are intentionally independent).

## Requirements

- Node.js >= 18
- pnpm 9 (`packageManager` pinned in `package.json`)

## Getting started

```sh
pnpm install
```

## Common tasks

Run from the repo root (Turborepo orchestrates each workspace):

```sh
pnpm dev            # dev servers for all apps/packages
pnpm build          # build everything
pnpm lint           # lint
pnpm check-types    # type-check
pnpm format         # prettier write
```

Filter to a single workspace, e.g. the dashboard:

```sh
pnpm exec turbo run dev --filter=dash
```

### fsUI registry

The registry is generated inside `packages/fsui` and published as static JSON
served at [`fastschema.com/r`](https://fastschema.com/r):

```sh
pnpm --filter @fastschema/fsui build   # generate registry.json + `shadcn build` → public/r/*.json
pnpm --filter @fastschema/fsui dev     # watch sources and regenerate
```

## License

MIT
