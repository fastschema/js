import { changePasswordDataSchema, FsRequestError } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { Fragment, useState } from "react";

import { SubmitButton, SubmitForm } from "@/components/fsui/fsform/fsform";
import { useCountdown } from "@/components/fsui/fspage-login/use-countdown";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { ChangePasswordData } from "fastschema";

const FIELDS = [
  ["current_password", "Current password", "current-password"],
  ["new_password", "New password", "new-password"],
  ["confirm_password", "Confirm new password", "new-password"],
] as const;

interface ChangePasswordFormProps {
  /** Tells password managers which account the new password belongs to. */
  username?: string;
  onChanged: () => Promise<void> | void;
}

export const ChangePasswordForm = ({
  username,
  onChanged,
}: ChangePasswordFormProps) => {
  const { fastschema } = useFastSchema();
  const [error, setError] = useState<string>();
  const [waitSeconds, setWaitSeconds] = useCountdown();

  const onSubmit = async ({ value }: { value: ChangePasswordData }) => {
    setError(undefined);
    try {
      await fastschema.auth().changePassword(value);
    } catch (error_) {
      setError((error_ as Error).message);
      if (error_ instanceof FsRequestError && error_.status === 429) {
        setWaitSeconds(error_.retryAfter ?? 0);
      }
      return;
    }
    await onChanged();
  };

  return (
    <SubmitForm<typeof changePasswordDataSchema>
      formSchema={changePasswordDataSchema}
      validationMethod="onChange"
      manualSubmitter
      onSubmit={onSubmit}
      defaultValues={{
        current_password: "",
        new_password: "",
        confirm_password: "",
      }}
      className="flex max-w-sm flex-col gap-5"
      render={(form) => (
        <Fragment>
          <input
            type="text"
            autoComplete="username"
            value={username ?? ""}
            readOnly
            hidden
          />
          {FIELDS.map(([name, label, autoComplete]) => (
            <form.Field
              key={name}
              name={name}
              children={(field) => {
                const isInvalid =
                  (field.state.meta.isBlurred ||
                    form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={name}>{label}</FieldLabel>
                    <Input
                      id={name}
                      name={name}
                      type="password"
                      autoComplete={autoComplete}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      aria-describedby={isInvalid ? `${name}-error` : undefined}
                    />
                    {isInvalid && (
                      <FieldError
                        id={`${name}-error`}
                        errors={field.state.meta.errors}
                      />
                    )}
                  </Field>
                );
              }}
            />
          ))}
          {error && <FieldError>{error}</FieldError>}
          <form.Subscribe
            selector={(state) => state.isSubmitting}
            children={(isSubmitting) => (
              <SubmitButton
                className="self-start"
                text={
                  waitSeconds > 0
                    ? `Try again in ${waitSeconds} s`
                    : "Change password"
                }
                loadingText="Changing..."
                disabled={waitSeconds > 0}
                isSubmitting={isSubmitting}
              />
            )}
          />
        </Fragment>
      )}
    />
  );
};
