import { useFastSchema } from "fastschema/react";
import { LoaderIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { SchemaDefinition } from "fastschema";

/** The fields of other schemas that the server removes together with a schema. */
export const relationFieldsTo = (name: string, schemas: SchemaDefinition[]) =>
  schemas
    .filter((s) => s.name !== name && !s.is_junction_schema)
    .flatMap((s) =>
      s.fields
        .filter((f) => f.type === "relation" && f.relation?.schema === name)
        .map((f) => `${s.name}.${f.name}`),
    );

export const DeleteSchema = ({
  schema,
  onDeleted,
}: {
  schema: SchemaDefinition;
  onDeleted: () => void;
}) => {
  const { fastschema } = useFastSchema();
  const [open, setOpen] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const { name, namespace } = schema;
  const relationFields = relationFieldsTo(
    name,
    fastschema.state().appConfig?.schemas ?? [],
  );
  const inputId = `delete-schema-${name}`;

  const deleteSchema = async () => {
    setIsDeleting(true);
    try {
      await fastschema.schemas().delete(name);
      setOpen(false);
      toast.success(`Schema ${name} deleted`);
      onDeleted();
    } catch (error) {
      toast.error(`Failed to delete schema: ${(error as Error).message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (isDeleting) return;
        setTypedName("");
        setOpen(next);
      }}
    >
      <AlertDialogTrigger asChild>
        <button
          type="button"
          className="text-destructive cursor-pointer hover:underline"
          aria-label={`Delete schema ${name}`}
        >
          Delete
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (typedName === name && !isDeleting) void deleteSchema();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete schema {name}?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-left">
                <p>
                  Its content is no longer available in the dashboard and the
                  API. This cannot be undone here.
                </p>
                {relationFields.length > 0 && (
                  <p>
                    These relation fields are removed from the other schemas:{" "}
                    <span className="text-foreground break-words">
                      {relationFields.join(", ")}
                    </span>
                    .
                  </p>
                )}
                <p>
                  The table <span className="text-foreground">{namespace}</span>{" "}
                  and its records stay in the database. A new schema with the
                  same namespace uses that table again.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-2">
            <Label htmlFor={inputId}>
              <span>
                Type <strong>{name}</strong> to confirm
              </span>
            </Label>
            <Input
              id={inputId}
              value={typedName}
              autoComplete="off"
              spellCheck={false}
              disabled={isDeleting}
              onChange={(event) => setTypedName(event.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              type="button"
              disabled={isDeleting}
            >
              Cancel
            </AlertDialogCancel>
            <Button
              type="submit"
              variant="destructive"
              disabled={typedName !== name || isDeleting}
            >
              {isDeleting && <LoaderIcon className="animate-spin" />}
              Delete schema
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
};
