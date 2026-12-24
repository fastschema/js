import {
  Code,
  ShieldCheck,
  ShieldX,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import {
  getPermissionRuleError,
  moveModifierToRule,
  type PermissionMode,
  type PermissionState,
} from "../permission-value";

export interface PermissionItemProps {
  permission: PermissionState;
  onChange: (permission: PermissionState) => void;
  onRemove: (resource: string) => void;
}

const MODES = {
  allow: {
    label: "Allow",
    icon: ShieldCheck,
    color:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400",
  },
  deny: {
    label: "Deny",
    icon: ShieldX,
    color: "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400",
  },
  rule: {
    label: "Rule",
    icon: Code,
    color:
      "bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400",
  },
} as const;

const UnenforcedModifier = ({
  permission,
  onChange,
}: Pick<PermissionItemProps, "permission" | "onChange">) => (
  <div className="bg-muted/30 space-y-2 rounded-md border p-3 text-xs">
    <p className="flex items-start gap-2">
      <TriangleAlert className="mt-px size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
      <span>
        This older rule is not enforced. The setting above decides the access.
      </span>
    </p>
    <pre className="max-h-24 overflow-auto font-mono break-all whitespace-pre-wrap">
      {permission.modifier}
    </pre>
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="h-7 text-xs"
      onClick={() => onChange(moveModifierToRule(permission))}
    >
      Use as rule
    </Button>
  </div>
);

export const PermissionItem = ({
  permission,
  onChange,
  onRemove,
}: PermissionItemProps) => {
  const errorId = useId();
  const { resource, mode, rule, modifier } = permission;
  const { icon: ModeIcon, color } = MODES[mode];
  const ruleError = getPermissionRuleError(permission);

  return (
    <div
      role="group"
      aria-label={resource}
      className="border-border bg-card space-y-3 rounded-lg border p-3 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-md",
            color,
          )}
        >
          <ModeIcon className="size-3.5" />
        </div>
        <span className="text-foreground min-w-0 flex-1 basis-40 font-mono text-sm font-medium break-all">
          {resource}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-label={`Access for ${resource}`}
            value={mode}
            // The group reports "" when the active item is pressed again.
            onValueChange={(next) =>
              next && onChange({ ...permission, mode: next as PermissionMode })
            }
          >
            {Object.entries(MODES).map(([value, { label }]) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground h-7 px-2 text-xs"
              >
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-7"
                  aria-label={`Remove ${resource}`}
                  onClick={() => onRemove(resource)}
                >
                  <XCircle className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Remove permission</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {mode === "rule" && (
        <div className="space-y-1.5">
          <Textarea
            value={rule}
            onChange={(e) => onChange({ ...permission, rule: e.target.value })}
            placeholder={'$context.User().Username == "admin"'}
            aria-label={`Rule for ${resource}`}
            aria-invalid={Boolean(ruleError)}
            aria-describedby={ruleError ? errorId : undefined}
            className="min-h-16 resize-y font-mono text-xs"
            spellCheck={false}
          />
          {ruleError ? (
            <FieldError
              id={errorId}
              className="text-xs"
            >
              {ruleError}
            </FieldError>
          ) : (
            <p className="text-muted-foreground text-xs">
              Access is allowed when this expression is true.
            </p>
          )}
        </div>
      )}

      {modifier?.trim() && (
        <UnenforcedModifier
          permission={permission}
          onChange={onChange}
        />
      )}
    </div>
  );
};
