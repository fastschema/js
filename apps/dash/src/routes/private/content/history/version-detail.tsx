import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";

import { VersionChanges } from "@/components/fsui/fspage-content-form";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import type {
  ContentVersionChanges,
  PKType,
  SchemaDefinition,
} from "fastschema";

export interface VersionDetailProps {
  schemaDef: SchemaDefinition;
  id: PKType;
  number: number;
  /** The version before this one, if there is one. */
  previous?: number;
}

type Mode = "previous" | "current";

/** What a version has changed, or how the record differs from it now. */
export const VersionDetail = ({
  schemaDef,
  id,
  number,
  previous,
}: VersionDetailProps) => {
  const { fastschema } = useFastSchema();
  const [mode, setMode] = useState<Mode>(previous ? "previous" : "current");
  const [result, setResult] = useState<ContentVersionChanges>();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setResult(undefined);
    setError("");
    const schema = fastschema.schema(schemaDef.name);
    (mode === "previous" && previous
      ? schema.compareVersions(id, previous, number)
      : schema.compareVersions(id, number)
    )
      .then((changes) => {
        if (active) setResult(changes);
      })
      .catch((error_: unknown) => {
        if (active) setError((error_ as Error).message);
      });
    return () => {
      active = false;
    };
  }, [fastschema, schemaDef.name, id, number, previous, mode]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <Tabs
        value={mode}
        onValueChange={(value) => setMode(value as Mode)}
      >
        <TabsList>
          <TabsTrigger
            value="previous"
            disabled={!previous}
          >
            Changes in this version
          </TabsTrigger>
          <TabsTrigger value="current">Changes since then</TabsTrigger>
        </TabsList>
      </Tabs>
      <div
        role="region"
        aria-label="Compare"
        // The keyboard can only scroll what has the focus.
        tabIndex={0}
        className="focus-visible:ring-ring min-h-0 flex-1 overflow-y-auto rounded-md outline-none focus-visible:ring-2"
      >
        {!result && !error && (
          <p className="text-muted-foreground text-sm">Loading...</p>
        )}
        {error && (
          <p
            role="alert"
            className="text-destructive text-sm"
          >
            {error}
          </p>
        )}
        {result && (
          <VersionChanges
            schemaDef={schemaDef}
            changes={result.changes}
            changed={result.changed}
            notStored={result.not_stored}
            notStoredFields={result.not_stored_fields}
          />
        )}
      </div>
    </div>
  );
};
