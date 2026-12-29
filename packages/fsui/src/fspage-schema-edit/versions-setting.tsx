import { useRef } from "react";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { useSavedDefinition, useSchemaEditForm } from "./context";

import type { SchemaVersions } from "fastschema";

/** Turns the history of the records on, and sets how many versions are kept. */
export const VersionsSetting = ({ className }: { className?: string }) => {
  const form = useSchemaEditForm();
  const { versions: saved } = useSavedDefinition();
  // Off and on again must not lose the excluded fields.
  const last = useRef<SchemaVersions>(saved ?? {});

  return (
    <form.Field
      name="versions"
      children={(field) => {
        const versions = field.state.value as SchemaVersions | undefined;
        const change = (next?: SchemaVersions) => {
          if (next) last.current = next;
          field.handleChange(next as never);
        };
        return (
          <div className={cn(className, "gap-2")}>
            <label
              className="flex cursor-pointer items-center gap-2"
              title="Keeps the earlier states of every record, to compare and restore them. Roles with all permissions for the content can also read and restore versions."
            >
              <span className={cn(!versions && "text-muted-foreground")}>
                Versions
              </span>
              <Switch
                checked={!!versions}
                onCheckedChange={(on) => change(on ? last.current : undefined)}
                aria-label="Versions"
                className="cursor-pointer"
              />
            </label>
            {versions && (
              <label className="text-muted-foreground flex items-center gap-1">
                Keep
                <Input
                  type="number"
                  min={1}
                  step={1}
                  value={versions.keep || ""}
                  // The server has a default for a schema without a number.
                  placeholder="Default"
                  aria-label="Versions to keep of a record"
                  className="h-6 w-20 px-1 text-xs"
                  onChange={(e) =>
                    change({
                      ...versions,
                      keep: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
              </label>
            )}
          </div>
        );
      }}
    />
  );
};
