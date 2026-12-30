import { useFastSchema } from "fastschema/react";
import { useId, useRef, useState, type FormEvent } from "react";

import { useReturnFocus } from "@/components/fsui/fscommon/use-return-focus";
import { SubmitButton } from "@/components/fsui/fsform/fsform";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { checkPassphrase, MIN_PASSPHRASE } from "./backup-utils";

// It is gone with the dialog, so nothing keeps the passphrase.
const BackupForm = ({
  keep,
  onStarted,
}: {
  keep: number;
  onStarted: () => void;
}) => {
  const { fastschema } = useFastSchema();
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  const [passphrase, setPassphrase] = useState("");
  const [repeated, setRepeated] = useState("");
  const [errors, setErrors] = useState<{
    passphrase?: string;
    repeated?: string;
    server?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = checkPassphrase(passphrase, repeated);
    setErrors(found);
    if (found.passphrase || found.repeated) {
      requestAnimationFrame(() =>
        form.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await fastschema.backups().create(passphrase);
      onStarted();
    } catch (error) {
      setErrors({
        server: error instanceof Error ? error.message : String(error),
      });
      setIsSubmitting(false);
    }
  };

  return (
    <form
      ref={form}
      noValidate
      className="flex min-w-0 flex-col gap-5"
      onSubmit={submit}
    >
      <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
        <li>
          <strong className="text-foreground">
            The content of uploaded files is not in the backup.
          </strong>{" "}
          Copy the files of all disks as well.
        </li>
        <li>
          <strong className="text-foreground">
            Without the passphrase, nobody can restore the backup.
          </strong>{" "}
          The server does not keep it, so store it in a password manager.
        </li>
        <li>
          Schemas cannot be changed until the backup is finished. Content can.
        </li>
        <li>
          The server keeps {keep} complete backups and then deletes the oldest
          one.
        </li>
      </ul>

      <Field data-invalid={!!errors.passphrase}>
        <FieldLabel htmlFor={`${id}-passphrase`}>Passphrase</FieldLabel>
        <Input
          id={`${id}-passphrase`}
          type="password"
          autoComplete="new-password"
          placeholder={`At least ${MIN_PASSPHRASE} characters`}
          value={passphrase}
          onChange={(event) => setPassphrase(event.target.value)}
          aria-invalid={!!errors.passphrase}
          aria-describedby={
            errors.passphrase ? `${id}-passphrase-error` : undefined
          }
        />
        <FieldError id={`${id}-passphrase-error`}>
          {errors.passphrase}
        </FieldError>
      </Field>

      <Field data-invalid={!!errors.repeated}>
        <FieldLabel htmlFor={`${id}-repeated`}>Repeat passphrase</FieldLabel>
        <Input
          id={`${id}-repeated`}
          type="password"
          autoComplete="new-password"
          value={repeated}
          onChange={(event) => setRepeated(event.target.value)}
          aria-invalid={!!errors.repeated}
          aria-describedby={
            errors.repeated ? `${id}-repeated-error` : undefined
          }
        />
        <FieldError id={`${id}-repeated-error`}>{errors.repeated}</FieldError>
      </Field>

      <FieldError>{errors.server}</FieldError>
      <SubmitButton
        text="Start backup"
        loadingText="Starting..."
        isSubmitting={isSubmitting}
      />
    </form>
  );
};

export const BackupDialog = ({
  open,
  keep,
  onClose,
  onStarted,
}: {
  open: boolean;
  keep: number;
  onClose: () => void;
  onStarted: () => void;
}) => {
  const returnFocus = useReturnFocus(open);

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => !isOpen && onClose()}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto"
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader>
          <DialogTitle>Create a backup</DialogTitle>
          <DialogDescription>
            An encrypted copy of the database and the schemas.
          </DialogDescription>
        </DialogHeader>
        <BackupForm
          keep={keep}
          onStarted={onStarted}
        />
      </DialogContent>
    </Dialog>
  );
};
