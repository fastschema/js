import { FsRequestError } from "fastschema";
import { Fragment, useId, useState } from "react";

import { SubmitButton, SubmitForm } from "@/components/fsui/fsform/fsform";
import { useCountdown } from "@/components/fsui/fspage-login/use-countdown";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type * as z from "zod";

type TextFormSchema = z.ZodObject<Record<string, z.ZodString>>;

interface TextFormField<Name extends string> {
  name: Name;
  label: string;
  type?: "email" | "password";
  autoComplete: string;
}

interface TextFormProps<Name extends string> {
  schema: z.ZodObject<Record<Name, z.ZodString>>;
  fields: TextFormField<Name>[];
  submitText: string;
  loadingText: string;
  onSubmit: (values: Record<Name, string>) => Promise<void>;
}

/** A form of text fields that shows the errors of the server above its button. */
export const TextForm = <Name extends string>({
  schema,
  fields,
  submitText,
  loadingText,
  onSubmit,
}: TextFormProps<Name>) => {
  const id = useId();
  const [error, setError] = useState<string>();
  const [waitSeconds, setWaitSeconds] = useCountdown();

  const handleSubmit = async ({ value }: { value: Record<string, string> }) => {
    setError(undefined);
    try {
      await onSubmit(value as Record<Name, string>);
    } catch (error_) {
      setError((error_ as Error).message);
      if (error_ instanceof FsRequestError && error_.status === 429) {
        setWaitSeconds(error_.retryAfter ?? 0);
      }
    }
  };

  return (
    <SubmitForm<TextFormSchema>
      formSchema={schema as TextFormSchema}
      validationMethod="onChange"
      manualSubmitter
      onSubmit={handleSubmit}
      defaultValues={Object.fromEntries(fields.map(({ name }) => [name, ""]))}
      className="flex flex-col gap-5"
      render={(form) => (
        <Fragment>
          {fields.map(({ name, label, type, autoComplete }) => (
            <form.Field
              key={name}
              name={name as string}
              children={(field) => {
                const isInvalid =
                  (field.state.meta.isBlurred ||
                    form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={id + name}>{label}</FieldLabel>
                    <Input
                      id={id + name}
                      name={name}
                      type={type}
                      autoComplete={autoComplete}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      aria-describedby={
                        isInvalid ? `${id + name}-error` : undefined
                      }
                    />
                    {isInvalid && (
                      <FieldError
                        id={`${id + name}-error`}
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
                text={
                  waitSeconds > 0 ? `Try again in ${waitSeconds} s` : submitText
                }
                loadingText={loadingText}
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
