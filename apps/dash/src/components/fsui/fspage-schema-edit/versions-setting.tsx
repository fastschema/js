import { useStore } from "@tanstack/react-form";
import { Fragment, useRef } from "react";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { useSavedDefinition, useSchemaEditForm } from "./context";

import type { SchemaVersions } from "fastschema";

/** Turns the history of the records on, and sets how many versions are kept. */
export const VersionsSetting = ({ className }: { className?: string }) => {
  const form = useSchemaEditForm();
  const { name, versions: saved } = useSavedDefinition();
  // Off and on again must not lose the excluded fields.
  const last = useRef<SchemaVersions>(saved ?? {});

  // Not a form.Field: it goes back to the saved value if the value is undefined, so the
  // versions could not be turned off.
  const versions = useStore(
    form.store,
    (state) => state.values.versions as SchemaVersions | undefined,
  );
  const change = (next?: SchemaVersions) => {
    if (next) last.current = next;
    form.setFieldValue("versions", next as never);
  };

  return (
    <Fragment>
      <div className={cn(className, "gap-2")}>
        <label
          className="flex cursor-pointer items-center gap-2"
          title="Keeps the earlier states of every record, to compare and restore them."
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
      {versions && (
        <p className="text-muted-foreground basis-full text-xs">
          A role with the permission versions can see all former states of the
          records that it can see now.
          {!saved &&
            name &&
            ` Versions from an earlier time when they were on cannot be used anymore. To delete them: fastschema content versions purge ${name}`}
        </p>
      )}
      {!versions && saved && (
        <p className="text-destructive basis-full text-xs">
          Without versions, the history of the records ends. If you turn them on
          again after you have saved, the versions of today cannot be used
          anymore.
        </p>
      )}
    </Fragment>
  );
};
