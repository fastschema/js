#!/usr/bin/env bash
# Installs all components of the registry in an empty project, the way a user
# does, and checks the types. Run "pnpm build" before.
set -euo pipefail
cd "$(dirname "$0")/.."
root=$PWD
port=${PORT:-3901}
project=$(mktemp -d)
npx -y serve@14 public -l "$port" -C >/dev/null 2>&1 &
server=$!
trap 'kill $server 2>/dev/null || true; rm -rf "$project"' EXIT

cd "$project"
mkdir -p src/lib
cat > package.json <<'JSON'
{ "name": "consumer", "private": true, "type": "module" }
JSON
cat > tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "target": "ES2022", "lib": ["ES2022", "DOM", "DOM.Iterable"], "module": "ESNext",
    "moduleResolution": "bundler", "jsx": "react-jsx", "strict": true, "noEmit": true,
    "skipLibCheck": true, "types": ["vite/client"], "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
JSON
echo '@import "tailwindcss";' > src/index.css
cat > src/lib/utils.ts <<'TS'
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
TS
sed -e 's|"css": ""|"css": "src/index.css"|' \
  -e "s|\"\$schema\"|\"registries\": { \"@fastschema\": \"http://localhost:$port/r/{name}.json\" },\n  \"\$schema\"|" \
  "$root/components.json" > components.json
npm install --no-audit --no-fund --silent react@19 react-dom@19 tailwindcss@4 clsx \
  tailwind-merge typescript@5.9 vite@7 @types/react@19 @types/react-dom@19

names=$(node -p "require('$root/registry.json').items.map((i) => '@fastschema/' + i.name).join(' ')")
# shellcheck disable=SC2086
npx -y shadcn@4.2.0 add $names --yes --overwrite < /dev/null
npx tsc
echo "All components are installed and their types are correct."
