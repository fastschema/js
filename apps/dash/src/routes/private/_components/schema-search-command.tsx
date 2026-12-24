import { Command as CommandPrimitive } from "cmdk";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { getGlobalNavigateFunction } from "@/components/fsui/fscommon";
import {
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

import { buildContentMenuItems } from "./content-menu-grouping";

import type { MenuItemData } from "@/components/fsui/fslayout";
import type { SchemaDefinition } from "fastschema";

/**
 * Schema search as an inline combobox: a pinned input in the sidebar whose
 * matches drop down in an overlay as you type (cmdk handles fuzzy filtering
 * and keyboard navigation). Always shown in the sidebar header.
 */
export const SchemaSearchCommand = ({
  schemas,
}: {
  schemas: SchemaDefinition[];
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = getGlobalNavigateFunction();
  const { state, isMobile } = useSidebar();
  // Collapsed to icons there is no room for the input, so the header shows a
  // magnifier and the whole combobox opens beside it.
  const iconMode = state === "collapsed" && !isMobile;

  // Flatten the grouped menu tree into a single ordered list of schema leaves.
  // The dropdown is a flat search list (no headings) for a clean, uniform
  // rhythm — the sidebar itself already exposes the prefix grouping.
  const leaves = useMemo(() => {
    const out: MenuItemData[] = [];
    const walk = (entries: MenuItemData[]) => {
      for (const entry of entries) {
        if (entry.items?.length) {
          walk(entry.items);
        } else {
          out.push(entry);
        }
      }
    };
    walk(buildContentMenuItems(schemas));
    return out;
  }, [schemas]);
  // ⌘K / Ctrl+K focuses the search input.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // In icon mode the input only exists once the panel is open, so focus it then
  // rather than at the moment the shortcut fires.
  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  // cmdk always says "expanded", because its list is always open.
  useEffect(() => {
    inputRef.current?.setAttribute("aria-expanded", String(open));
  }, [open, iconMode]);

  // Close the dropdown when clicking outside the combobox.
  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const goTo = (url?: string) => {
    if (!url) {
      return;
    }
    setOpen(false);
    setQuery("");
    navigate(url);
  };

  const renderItem = (entry: MenuItemData) => (
    <CommandItem
      key={entry.url}
      value={entry.title}
      onSelect={() => goTo(entry.url)}
    >
      {entry.title}
    </CommandItem>
  );

  const inputRow = (
    <div className="border-sidebar-border bg-background focus-within:ring-ring/40 flex h-8 w-full items-center gap-2 rounded-md border px-2 focus-within:ring-2">
      <Search className="text-muted-foreground size-4 shrink-0" />
      <CommandPrimitive.Input
        ref={inputRef}
        value={query}
        onValueChange={(value) => {
          setQuery(value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search schemas..."
        className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-hidden"
      />
      {query ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
          className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );

  return (
    <CommandPrimitive
      ref={containerRef}
      label="Search schemas"
      // mx-2 matches the logo button's horizontal padding so the input's left
      // edge lines up with the logo content (header p-2 + button p-2).
      className={cn("relative", iconMode ? "flex justify-center" : "mx-2")}
      onBlur={(event) => {
        // A click in the list has no related target and must not close it.
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
        } else if (!open && ["ArrowDown", "Enter"].includes(event.key)) {
          // The list is hidden. Show it first, do not pick from it.
          event.preventDefault();
          setOpen(true);
        }
      }}
    >
      {iconMode ? (
        <button
          type="button"
          aria-label="Search schemas"
          title="Search schemas"
          onClick={() => setOpen((value) => !value)}
          className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex size-8 cursor-pointer items-center justify-center rounded-md"
        >
          <Search className="size-4" />
        </button>
      ) : (
        inputRow
      )}

      {/* The input refers to the list by its id, so a closed list is hidden and
          not removed. */}
      {open || !iconMode ? (
        <div
          hidden={!open}
          className={cn(
            "bg-popover text-popover-foreground absolute z-50 overflow-hidden rounded-md border shadow-md",
            iconMode
              ? "top-0 left-full ml-2 w-64"
              : "top-[calc(100%+0.25rem)] left-0 w-full",
          )}
        >
          {iconMode ? <div className="p-1">{inputRow}</div> : null}
          <CommandList className="[&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
            <CommandEmpty>No schemas found.</CommandEmpty>
            <CommandGroup>{leaves.map(renderItem)}</CommandGroup>
          </CommandList>
        </div>
      ) : null}
    </CommandPrimitive>
  );
};
