import { useFastSchema } from "fastschema/react";
import { Check, ChevronRight, FolderOpen, Globe, Shield } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { FsDialog } from "@/components/fsui/fscommon/dialog";

import {
  filterResources,
  groupPermission,
  isResourceGroup,
} from "../resource-tree";

import type { Resource } from "fastschema";
import type { ReactNode } from "react";

export interface ResourcePickerProps {
  trigger?: ReactNode;
  selectedResources: string[];
  onSelect: (resourceIds: string[]) => void;
}

// Check if a resource is public
const isPublicResource = (resource: Resource): boolean => {
  return resource.meta?.public === true;
};

// Recursive resource tree item
const ResourceTreeItem = ({
  resource,
  selectedIds,
  onToggle,
  isSearching,
  label,
  level = 0,
  parentPath = "",
}: {
  resource: Resource;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  isSearching: boolean;
  label?: string;
  level?: number;
  parentPath?: string;
}) => {
  const [isExpanded, setIsOpen] = useState(level < 2);
  // The matches of a search would be hidden in closed groups.
  const isOpen = isSearching || isExpanded;
  const isGroup = isResourceGroup(resource);
  const isSelected = selectedIds.has(resource.id);
  const groupId = groupPermission(resource);
  const isPublic = isPublicResource(resource);
  const uniqueKey = parentPath ? `${parentPath}/${resource.id}` : resource.id;

  const selectedChildCount = useMemo(() => {
    if (!isGroup) return 0;
    const countSelected = (resources: Resource[]): number => {
      return resources.reduce((acc, r) => {
        if (r.group && r.resources?.length) {
          return acc + countSelected(r.resources);
        }
        return acc + (selectedIds.has(r.id) ? 1 : 0);
      }, 0);
    };
    return (
      countSelected(resource.resources || []) +
      (selectedIds.has(groupId) ? 1 : 0)
    );
  }, [groupId, isGroup, selectedIds, resource.resources]);

  if (isGroup) {
    return (
      <Collapsible
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        <CollapsibleTrigger asChild>
          <div
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                setIsOpen(!isOpen);
              }
            }}
            className={cn(
              "hover:bg-accent flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors select-none",
              level > 0 && "ml-4",
            )}
          >
            <ChevronRight
              className={cn(
                "text-muted-foreground size-4 transition-transform",
                isOpen && "rotate-90",
              )}
            />
            <FolderOpen className="size-4 text-amber-500" />
            <span className="font-medium">{resource.name}</span>
            {selectedChildCount > 0 && (
              <span className="text-primary bg-primary/10 ml-auto rounded px-1.5 py-0.5 text-xs">
                {selectedChildCount} selected
              </span>
            )}
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="border-border ml-4 space-y-1 border-l pl-2">
            <ResourceTreeItem
              resource={{ id: groupId, name: `All of ${resource.name}` }}
              label="all, also what is added later"
              selectedIds={selectedIds}
              onToggle={onToggle}
              isSearching={isSearching}
              level={level + 1}
              parentPath={uniqueKey}
            />
            {resource.resources?.map((child) => (
              <ResourceTreeItem
                key={`${uniqueKey}/${child.id}`}
                resource={child}
                selectedIds={selectedIds}
                onToggle={onToggle}
                isSearching={isSearching}
                level={level + 1}
                parentPath={uniqueKey}
              />
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    );
  }

  if (isPublic) {
    return (
      <div
        className={cn(
          "flex w-full cursor-not-allowed items-center gap-2 rounded-md px-2 py-1.5 text-sm opacity-50",
          level > 0 && "ml-4",
        )}
        title="Public resources don't require permissions"
      >
        <Checkbox
          disabled
          checked={false}
          className="pointer-events-none"
        />
        <Globe className="size-4 text-green-500" />
        <span className="min-w-0 font-mono text-xs break-all">
          {resource.id}
        </span>
        <span className="text-muted-foreground ml-auto text-xs">Public</span>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onToggle(resource.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onToggle(resource.id);
        }
      }}
      className={cn(
        "hover:bg-accent flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors select-none",
        level > 0 && "ml-4",
        isSelected && "bg-primary/5",
      )}
    >
      <Checkbox
        checked={isSelected}
        onCheckedChange={() => onToggle(resource.id)}
        onClick={(e) => e.stopPropagation()}
      />
      <Shield className="size-4 shrink-0 text-blue-500" />
      <span className="min-w-0 font-mono text-xs break-all">{resource.id}</span>
      {label && <span className="text-muted-foreground text-xs">{label}</span>}
      {isSelected && <Check className="text-primary ml-auto size-4" />}
    </div>
  );
};

export const ResourcePicker = ({
  trigger,
  selectedResources,
  onSelect,
}: ResourcePickerProps) => {
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [localSelected, setLocalSelected] = useState<Set<string>>(new Set());

  const handleOpenChange = useCallback((val: boolean) => {
    setOpen(val);
    if (!val) {
      setLocalSelected(new Set());
      setSearchQuery("");
    }
  }, []);

  const handleToggle = useCallback((id: string) => {
    setLocalSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleConfirm = useCallback(() => {
    onSelect(Array.from(localSelected));
    setOpen(false);
    setLocalSelected(new Set());
    setSearchQuery("");
  }, [localSelected, onSelect]);

  const filteredTree = useMemo(
    () =>
      filterResources(
        appConfig?.resources ?? [],
        new Set(selectedResources),
        searchQuery,
      ),
    [appConfig?.resources, searchQuery, selectedResources],
  );

  return (
    <FsDialog
      open={open}
      onOpenChange={handleOpenChange}
      hideCloseButton
      trigger={trigger}
      title={
        <div className="flex items-center gap-2">
          <Input
            type="text"
            aria-label="Search resources"
            placeholder="Search resources..."
            name="search_resources"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      }
      actions={{
        left: (
          <div className="text-muted-foreground flex items-center text-sm">
            {localSelected.size} permission{localSelected.size === 1 ? "" : "s"}{" "}
            selected
          </div>
        ),
        right: (
          <Button
            type="button"
            onClick={handleConfirm}
            size="sm"
            disabled={localSelected.size === 0}
          >
            Add Selected
          </Button>
        ),
      }}
    >
      <div className="flex h-full flex-col">
        <ScrollArea className="flex-1 [&>[data-slot=scroll-area-viewport]>div]:block!">
          <div className="space-y-1 p-4">
            {filteredTree.length === 0 ? (
              <div className="text-muted-foreground py-8 text-center">
                {searchQuery
                  ? "No resources match your search."
                  : "All resources are already assigned."}
              </div>
            ) : (
              filteredTree.map((resource) => (
                <ResourceTreeItem
                  key={resource.id}
                  resource={resource}
                  selectedIds={localSelected}
                  onToggle={handleToggle}
                  isSearching={searchQuery.trim() !== ""}
                  parentPath=""
                />
              ))
            )}
          </div>
        </ScrollArea>
      </div>
    </FsDialog>
  );
};
