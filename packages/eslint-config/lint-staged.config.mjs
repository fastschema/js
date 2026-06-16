const config = {
  "*.{ts,tsx,mts,js,mjs}": [
    "eslint --max-warnings=0 --no-warn-ignored --fix --cache",
    "prettier --write",
    "vitest related --run",
  ],
  "*.{yaml,yml,json,md,mdx,css}": ["prettier --write"],
};

export default config;
