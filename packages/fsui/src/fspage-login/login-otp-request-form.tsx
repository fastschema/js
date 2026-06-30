import { useFastSchema } from "fastschema/react";

import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitForm, SubmitButton } from "@/components/fsui/fsform/fsform";

import { otpRequestSchema } from "./schema";

import type { OtpRequestValues } from "./schema";

interface OtpRequestResponse {
  message: string;
  session_id: string;
  expires_in: number;
}

export interface LoginOtpRequestFormProps {
  onSuccess: (sessionId: string, email: string) => void;
  onError: (error: Error) => void;
}

// Step 1 of OTP login: collects the user's email and POSTs to /auth/otp/request.
// On success, calls onSuccess with the session_id and email for step 2.
export function LoginOtpRequestForm({
  onSuccess,
  onError,
}: LoginOtpRequestFormProps) {
  const { fastschema } = useFastSchema();

  const handleSubmit = async ({ value }: { value: OtpRequestValues }) => {
    try {
      const response = await fastschema
        .request()
        .post<OtpRequestResponse, { email: string }>("/auth/otp/request", {
          data: { email: value.email },
        });
      onSuccess(response.session_id, value.email);
    } catch (error) {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  };

  return (
    <SubmitForm<typeof otpRequestSchema>
      formSchema={otpRequestSchema}
      validationMethod="onChange"
      manualSubmitter={true}
      onSubmit={handleSubmit}
      defaultValues={{ email: "" }}
      submitter={{ text: "Send OTP", loadingText: "Sending..." }}
      render={(form) => (
        <FieldGroup>
          <form.Field
            name="email"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="email"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="email@domain.ltd"
                    autoComplete="email"
                  />
                  {isInvalid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </Field>
              );
            }}
          />
          <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting]}
            children={([canSubmit, isSubmitting]) => (
              <Field>
                <SubmitButton
                  text="Send OTP"
                  disabled={!canSubmit || (isSubmitting as boolean)}
                  loadingText="Sending..."
                  isSubmitting={isSubmitting as boolean}
                />
              </Field>
            )}
          />
        </FieldGroup>
      )}
    />
  );
}
