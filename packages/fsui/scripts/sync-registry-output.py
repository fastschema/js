#!/usr/bin/env python3
"""Refresh public/r/*.json from registry.json and the component sources.

`pnpm build` shells out to `shadcn build`, which needs network access. This
script performs the same file-content embedding offline. It only rewrites the
items whose payload actually changed, so the diff stays reviewable.

Usage: python3 scripts/sync-registry-output.py [item-name ...]
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REGISTRY = ROOT / "registry.json"
OUT_DIR = ROOT / "public" / "r"
SCHEMA = "https://ui.shadcn.com/schema/registry-item.json"


def build_item(item: dict) -> dict:
    payload = {"$schema": SCHEMA, "name": item["name"]}
    for key in ("title", "description"):
        if key in item:
            payload[key] = item[key]
    for key in ("dependencies", "registryDependencies"):
        if item.get(key):
            payload[key] = item[key]

    files = []
    for entry in item["files"]:
        content = (ROOT / entry["path"]).read_text(encoding="utf-8")
        files.append(
            {"path": entry["path"], "content": content, "type": entry["type"]}
        )
    payload["files"] = files
    # `type` trails the payload and the file carries no final newline, matching
    # byte for byte what `shadcn build` emits.
    payload["type"] = item["type"]
    return payload


def main() -> int:
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    wanted = set(sys.argv[1:])
    changed = []

    for item in registry["items"]:
        if wanted and item["name"] not in wanted:
            continue

        target = OUT_DIR / f"{item['name']}.json"
        payload = build_item(item)
        text = json.dumps(payload, indent=2, ensure_ascii=False)

        if not target.exists() or target.read_text(encoding="utf-8") != text:
            target.write_text(text, encoding="utf-8")
            changed.append(item["name"])

    print("updated:", ", ".join(changed) if changed else "(nothing)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
