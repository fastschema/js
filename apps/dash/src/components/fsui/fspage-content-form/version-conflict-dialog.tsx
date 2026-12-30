import { useFastSchema } from "fastschema/react";
import { Fragment, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Time } from "@/components/fsui/fscommon";
import { useReturnFocus } from "@/components/fsui/fscommon/use-return-focus";

import { VersionChanges } from "./version-changes";

import type {
  ContentVersion,
  ContentVersionChanges,
  PKType,
  SchemaDefinition,
  VersionConflict,
} from "fastschema";
import type { ReactNode } from "react";

export type VersionActor = Pick<ContentVersion, "actor_type"> & {
  actor_id?: string | null;
};
export type RenderVersionActor = (actor: VersionActor) => ReactNode;

const actorTypes: Record<ContentVersion["actor_type"], string> = {
  user: "Another user",
  api_key: "An API key",
  guest: "A visitor",
  system: "The server",
};

export interface VersionConflictDialogProps {
  schemaDef: SchemaDefinition;
  id: PKType;
  /** The version that the form has loaded. */
  baseVersion: number;
  conflict: VersionConflict | null;
  renderActor?: RenderVersionActor;
  onClose: () => void;
  onOverwrite: () => void;
  /** Loads the record again. The changes in the form are lost. */
  onReload?: () => void;
}

/** Asks what to do if someone else has saved the record that the form edits. */
export const VersionConflictDialog = ({
  schemaDef,
  id,
  baseVersion,
  conflict,
  renderActor,
  onClose,
  onOverwrite,
  onReload,
}: VersionConflictDialogProps) => {
  const { fastschema } = useFastSchema();
  const returnFocus = useReturnFocus(conflict !== null);
  const [theirs, setTheirs] = useState<ContentVersionChanges | null>(null);
  const [error, setError] = useState("");
  const version = conflict?.version;

  useEffect(() => {
    setTheirs(null);
    setError("");
  }, [version]);

  const showTheirs = async () => {
    if (!version) return;
    try {
      setTheirs(
        // The first change of a record stores the record before it as version 1.
        await fastschema
          .schema(schemaDef.name)
          .compareVersions(id, baseVersion || 1, version),
      );
    } catch (error_) {
      setError((error_ as Error).message);
    }
  };

  const actorType = conflict?.actor_type;

  return (
    <Dialog
      open={conflict !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent
        className="sm:max-w-2xl"
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader>
          <DialogTitle>Someone else has changed this record</DialogTitle>
          <DialogDescription>
            {actorType && conflict ? (
              <Fragment>
                {renderActor?.({ ...conflict, actor_type: actorType }) ??
                  actorTypes[actorType]}{" "}
                saved it{" "}
                <Time
                  value={conflict.created_at}
                  format="relative"
                />
                , after you opened it.{" "}
              </Fragment>
            ) : null}
            Your changes are not saved. If you overwrite, only the fields that
            you changed are replaced.
          </DialogDescription>
        </DialogHeader>
        {theirs && (
          <div
            role="region"
            aria-label="Their changes"
            // The keyboard can only scroll what has the focus.
            tabIndex={0}
            className="focus-visible:ring-ring max-h-[50vh] overflow-y-auto rounded-md outline-none focus-visible:ring-2"
          >
            <VersionChanges
              schemaDef={schemaDef}
              changes={theirs.changes}
              changed={theirs.changed}
              notStored={theirs.not_stored}
              notStoredFields={theirs.not_stored_fields}
              emptyText="No field that you can see is different."
            />
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="text-destructive text-sm"
          >
            The changes cannot be shown: {error}
          </p>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
          >
            Keep editing
          </Button>
          {!theirs && !!version && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void showTheirs()}
            >
              View their changes
            </Button>
          )}
          {onReload && (
            <Button
              type="button"
              variant="outline"
              onClick={onReload}
            >
              Discard mine
            </Button>
          )}
          <Button
            type="button"
            variant="destructive"
            onClick={onOverwrite}
          >
            Overwrite
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
