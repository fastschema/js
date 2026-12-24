import { FsRequestError } from "fastschema";
import { useFastSchema } from "fastschema/react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getGlobalLinkComponent } from "@/components/fsui/fscommon";
import { SubmitForm, SubmitButton } from "@/components/fsui/fsform/fsform";

import { loginFormSchema, type LoginFormValues } from "./schema";
import { cliLoginLocal } from "./cli-login-client";
import { loadDashboard } from "./load-dashboard";
import { useCountdown } from "./use-countdown";

export interface LoginLocalFormProps {
  cliCarrier?: string;
  links?: {
    passwordReset?: string;
    signUp?: string;
  };
  onLoginSuccess?: () => void;
  onLoginError?: (error: Error) => void;
}

// Renders the email/password login form.
// CLI mode (cliCarrier present): POST /auth/cli/login/local then navigate to the
// loopback redirect; the JWT never enters the browser auth store.
// Normal mode: auth().login("local") stores the token via the SDK auth store.
export function LoginLocalForm({
  cliCarrier,
  links,
  onLoginSuccess,
  onLoginError,
}: LoginLocalFormProps) {
  const Link = getGlobalLinkComponent();
  const { fastschema, setAuthUser } = useFastSchema();
  const [waitSeconds, setWaitSeconds] = useCountdown();

  const onSubmit = async ({ value }: { value: LoginFormValues }) => {
    try {
      if (cliCarrier) {
        // CLI mode: token delivered to loopback, never stored in browser
        const { redirect } = await cliLoginLocal(
          fastschema.request(),
          value.login,
          value.password,
          cliCarrier,
        );
        window.location.href = redirect;
        return;
      }

      // Normal mode: token persisted by the SDK auth store
      const res = await fastschema.auth().login("local", value);
      if (!res.token || !res.user) {
        throw new Error("Login failed");
      }
      setAuthUser(res.user);
      await loadDashboard(fastschema);
      onLoginSuccess?.();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Login error:", error);
      if (error instanceof FsRequestError && error.status === 429) {
        setWaitSeconds(error.retryAfter ?? 0);
      }
      onLoginError?.(error as Error);
    }
  };

  return (
    <SubmitForm<typeof loginFormSchema>
      formSchema={loginFormSchema}
      validationMethod="onChange"
      manualSubmitter={true}
      onSubmit={onSubmit}
      defaultValues={{ login: "", password: "" }}
      submitter={{ text: "Login", loadingText: "Logging in..." }}
      render={(form) => (
        <FieldGroup>
          <form.Field
            name="login"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>
                    Email or username
                  </FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="email@domain.ltd"
                    autoComplete="off"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          />

          <form.Field
            name="password"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <div className="flex items-center">
                    <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                    {links?.passwordReset && (
                      <Link
                        href={links.passwordReset}
                        className="ml-auto text-sm underline-offset-4 hover:underline"
                      >
                        Forgot your password?
                      </Link>
                    )}
                  </div>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="password"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="••••••••"
                    autoComplete="off"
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
                  text={
                    waitSeconds > 0 ? `Try again in ${waitSeconds} s` : "Login"
                  }
                  disabled={
                    !canSubmit || (isSubmitting as boolean) || waitSeconds > 0
                  }
                  loadingText="Logging in..."
                  isSubmitting={isSubmitting as boolean}
                />
                {links?.signUp && (
                  <FieldDescription className="text-center">
                    Don&apos;t have an account?{" "}
                    <Link href={links.signUp}>Sign up</Link>
                  </FieldDescription>
                )}
              </Field>
            )}
          />
        </FieldGroup>
      )}
    />
  );
}
