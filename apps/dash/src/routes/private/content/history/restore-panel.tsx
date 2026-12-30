import { getVersionConflict } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  VersionChanges,
  versionFieldLabel,
} from "@/components/fsui/fspage-content-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

import type { VersionChange } from "@/components/fsui/fspage-content-form";
import type {
  PKType,
  RestoredVersion,
  SchemaDefinition,
  SkippedVersionField,
} from "fastschema";

const reasons: Record<SkippedVersionField["reason"], string> = {
  field_removed: "the schema does not have this field anymore",
  not_in_version: "the version does not have this field",
  excluded: "versions do not store this field",
  hidden: "you cannot see this field",
  type_changed: "the field has another type now",
  invalid: "the value is not valid anymore",
  related_missing: "related records do not exist anymore",
  changed: "the server has stored another value",
};

interface Plan extends RestoredVersion {
  changes: Record<string, VersionChange>;
}

export interface RestorePanelProps {
  schemaDef: SchemaDefinition;
  id: PKType;
  number: number;
  onCancel: () => void;
  onRestored: () => void;
}

/** Shows what a restore would change, and restores the selected fields. */
export const RestorePanel = ({
  schemaDef,
  id,
  number,
  onCancel,
  onRestored,
}: RestorePanelProps) => {
  const { fastschema } = useFastSchema();
  const [plan, setPlan] = useState<Plan>();
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState("");
  const [isRestoring, setIsRestoring] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const schema = fastschema.schema(schemaDef.name);
    Promise.all([
      schema.restore(id, number, { dryRun: true }),
      schema.compareVersions(id, number),
    ])
      .then(([result, { changes }]) => {
        if (!active) return;
        const swapped = Object.entries(changes).map(([name, change]) => [
          name,
          { old: change.new, new: change.old },
        ]);
        setPlan({
          ...result,
          changes: Object.fromEntries(swapped) as Plan["changes"],
        });
      })
      .catch((error_: unknown) => {
        if (active) setError((error_ as Error).message);
      });
    return () => {
      active = false;
    };
  }, [fastschema, schemaDef.name, id, number, attempt]);

  const fields = plan?.restored.filter((name) => !left.has(name)) ?? [];

  const restore = async () => {
    if (!plan) return;
    setIsRestoring(true);
    setError("");
    try {
      await fastschema.schema(schemaDef.name).restore(id, number, {
        fields,
        // Restore only what is shown here.
        baseVersion: plan.version,
      });
      toast.success(`Version ${number} restored`);
      onRestored();
    } catch (error_) {
      if (getVersionConflict(error_)) {
        setPlan(undefined);
        setAttempt((current) => current + 1);
        setError("The record was changed meanwhile. Check the changes again.");
      } else {
        setError((error_ as Error).message);
      }
    } finally {
      setIsRestoring(false);
    }
  };

  const toggle = (name: string) =>
    setLeft((current) => {
      const next = new Set(current);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div
        role="region"
        aria-label="Restore"
        tabIndex={0}
        className="focus-visible:ring-ring min-h-0 flex-1 space-y-3 overflow-y-auto rounded-md outline-none focus-visible:ring-2"
      >
        {!plan && !error && (
          <p className="text-muted-foreground text-sm">Loading...</p>
        )}
        {plan && (
          <VersionChanges
            schemaDef={schemaDef}
            changes={plan.changes}
            changed={plan.restored}
            emptyText="There is nothing to restore."
            renderLabel={(name, label) => (
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={!left.has(name)}
                  onCheckedChange={() => toggle(name)}
                />
                {label}
              </label>
            )}
          />
        )}
        {!!plan?.skipped.length && (
          <div className="text-sm">
            <p className="font-medium">Not restored</p>
            <ul
              aria-label="Not restored"
              className="text-muted-foreground list-inside list-disc"
            >
              {plan.skipped.map(({ field, reason }) => (
                <li key={field}>
                  {versionFieldLabel(schemaDef, field)}:{" "}
                  {reasons[reason] ?? reason}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="text-destructive text-sm"
        >
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          size="sm"
          disabled={fields.length === 0 || isRestoring}
          onClick={() => void restore()}
        >
          {isRestoring ? "Restoring..." : "Restore these fields"}
        </Button>
      </div>
    </div>
  );
};
