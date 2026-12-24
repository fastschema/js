import { useFastSchema } from "fastschema/react";

import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitForm, SubmitButton } from "@/components/fsui/fsform/fsform";

import { loadDashboard } from "./load-dashboard";
import { otpVerifySchema } from "./schema";
import { cliLoginOtp } from "./cli-login-client";

import type { AuthData, AuthStore, User } from "fastschema";
import type { OtpVerifyValues } from "./schema";

// Auth.store is private in TypeScript but is a real runtime property.
// This interface lets us access it without using `any` to persist the token.
interface AuthWithStore {
  store: AuthStore;
}

export interface LoginOtpVerifyFormProps {
  sessionId: string;
  sentEmail: string;
  cliCarrier?: string;
  onBack: () => void;
  onLoginSuccess?: () => void;
  onLoginError?: (error: Error) => void;
}

// Step 2 of OTP login: verifies the one-time code.
// CLI mode: POSTs to /auth/cli/login/otp -> navigates window.location to loopback.
// Normal mode: POSTs to /auth/otp/verify -> persists token in auth store -> calls onLoginSuccess.
export function LoginOtpVerifyForm({
  sessionId,
  sentEmail,
  cliCarrier,
  onBack,
  onLoginSuccess,
  onLoginError,
}: LoginOtpVerifyFormProps) {
  const { fastschema, setAuthUser } = useFastSchema();

  const handleSubmit = async ({ value }: { value: OtpVerifyValues }) => {
    try {
      if (cliCarrier) {
        // CLI mode: token delivered to loopback, never stored in browser
        const { redirect } = await cliLoginOtp(
          fastschema.request(),
          sessionId,
          value.otp,
          cliCarrier,
        );
        window.location.href = redirect;
        return;
      }

      // Normal mode: verify and persist token via auth store
      const response = await fastschema
        .request()
        .post<
          AuthData,
          { session_id: string; otp: string }
        >("/auth/otp/verify", {
          data: { session_id: sessionId, otp: value.otp },
        });

      if (!response.token) {
        throw new Error("OTP verification failed");
      }

      // Auth class does not expose store.setToken() publicly; access via type
      // assertion to persist the token via the auth store for future page loads.
      const authInternal = fastschema.auth() as unknown as AuthWithStore;
      await authInternal.store.setToken(response.token, response.expires);
      if (response.refresh_token) {
        await authInternal.store.setRefreshToken(
          response.refresh_token,
          response.refresh_token_expires,
        );
      }

      // /auth/otp/verify returns only token fields (no user field).
      // Derive user from the token via useToken, then fetch authoritatively.
      fastschema.auth().useToken(response.token);
      const user = await fastschema.auth().me();
      if (user) setAuthUser(user as User);
      await loadDashboard(fastschema);
      onLoginSuccess?.();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("OTP verify error:", error);
      onLoginError?.(error instanceof Error ? error : new Error(String(error)));
    }
  };

  return (
    <SubmitForm<typeof otpVerifySchema>
      formSchema={otpVerifySchema}
      validationMethod="onChange"
      manualSubmitter={true}
      onSubmit={handleSubmit}
      defaultValues={{ otp: "" }}
      submitter={{ text: "Verify", loadingText: "Verifying..." }}
      render={(form) => (
        <FieldGroup>
          <p className="text-muted-foreground text-sm">
            Code sent to <span className="font-medium">{sentEmail}</span>.
          </p>
          <form.Field
            name="otp"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>One-time code</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="123456"
                    autoComplete="one-time-code"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          />
          <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting]}
            children={([canSubmit, isSubmitting]) => (
              <Field>
                <SubmitButton
                  text="Verify"
                  disabled={!canSubmit || (isSubmitting as boolean)}
                  loadingText="Verifying..."
                  isSubmitting={isSubmitting as boolean}
                />
                <button
                  type="button"
                  onClick={onBack}
                  className="text-muted-foreground mt-1 w-full text-center text-sm underline-offset-4 hover:underline"
                >
                  Use a different email
                </button>
              </Field>
            )}
          />
        </FieldGroup>
      )}
    />
  );
}
