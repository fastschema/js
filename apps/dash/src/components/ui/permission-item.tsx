import { Code, EyeOffIcon, XCircle, Shield } from "lucide-react";
import { useCallback } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import type { PermissionState } from "../context";

export interface PermissionItemProps {
  permission: PermissionState;
  onToggleExpand: (resource: string) => void;
  onRemove: (resource: string) => void;
  onModifierChange: (resource: string, modifier: string | null) => void;
}

const getPermissionIconColor = (resource: string): string => {
  if (resource.includes("user")) {
    return "bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400";
  }
  if (resource.includes("content") || resource.includes("publish")) {
    return "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400";
  }
  if (resource.includes("system") || resource.includes("log")) {
    return "bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400";
  }
  if (resource.includes("auth") || resource.includes("login")) {
    return "bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400";
  }
  return "bg-gray-50 text-gray-600 dark:bg-gray-900/20 dark:text-gray-400";
};

export const PermissionItem = ({
  permission,
  onToggleExpand,
  onRemove,
  onModifierChange,
}: PermissionItemProps) => {
  const iconColor = getPermissionIconColor(permission.resource);
  const hasModifier = !!permission.modifier;

  const handleModifierChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onModifierChange(permission.resource, e.target.value || null);
    },
    [permission.resource, onModifierChange],
  );

  const handleClearModifier = useCallback(() => {
    onModifierChange(permission.resource, null);
  }, [permission.resource, onModifierChange]);

  return (
    <div className="group border-border bg-card flex flex-col rounded-lg border shadow-sm transition-all hover:shadow-md">
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex size-6 items-center justify-center rounded-md ${iconColor}`}
          >
            <Shield className="size-3" />
          </div>
          <span className="text-foreground font-mono text-sm font-medium">
            {permission.resource}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-7"
                  onClick={() => onToggleExpand(permission.resource)}
                >
                  {permission.isExpanded ? (
                    <EyeOffIcon className="size-4" />
                  ) : (
                    <Code className="size-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {permission.isExpanded ? "Close Rule" : "Edit Rule"}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-7"
                  onClick={() => onRemove(permission.resource)}
                >
                  <XCircle className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Remove Permission</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {permission.isExpanded && (
        <div className="border-border bg-muted/10 animate-in fade-in slide-in-from-top-2 border-t p-3">
          <div className="bg-card border-border overflow-hidden rounded-md border shadow-sm">
            <div className="bg-muted/30 border-border flex items-center justify-between border-b px-3 py-1.5">
              <div className="flex items-center gap-2">
                <Code className="text-muted-foreground size-3.5" />
                <span className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
                  Rule Definition
                </span>
              </div>
              {hasModifier && (
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground text-[10px] transition-colors"
                  onClick={handleClearModifier}
                >
                  Clear
                </button>
              )}
            </div>
            <Textarea
              value={permission.modifier ?? ""}
              onChange={handleModifierChange}
              placeholder="// Enter custom rule logic..."
              className="min-h-[100px] resize-none rounded-none border-0 font-mono text-xs focus-visible:ring-0"
              spellCheck={false}
            />
          </div>
        </div>
      )}
    </div>
  );
};
