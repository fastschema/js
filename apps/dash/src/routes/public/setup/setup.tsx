import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { toast } from "sonner";

import {
  FastSchemaLogoIcon,
  getGlobalLinkComponent,
} from "@/components/fsui/fscommon";
import { SubmitButton, SubmitForm } from "@/components/fsui/fsform/fsform";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { setupFormSchema, type SetupFormValues } from "./schema";

const InvalidToken = () => {
  const Link = getGlobalLinkComponent();
  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl">Invalid setup token</h1>
      <p className="text-muted-foreground">
        The setup token is missing or has expired.
      </p>
      <Link
        href="/login"
        className="underline underline-offset-4"
      >
        Go to login
      </Link>
    </div>
  );
};

export const SetupPage = () => {
  const setupApi = getRouteApi("/setup");
  const { token } = setupApi.useSearch();
  const navigate = setupApi.useNavigate();
  const { fastschema } = useFastSchema();

  if (!token) {
    return <InvalidToken />;
  }

  const onSubmit = async ({ value }: { value: SetupFormValues }) => {
    try {
      const success = await fastschema.auth().setup(value);
      if (!success) {
        throw new Error("Setup failed");
      }

      toast.success("Setup successful");
      navigate({ to: "/login" });
    } catch (error) {
      const message = (error as Error)?.message || "Setup failed";
      // eslint-disable-next-line no-console
      console.error("Setup error:", error);
      toast.error(message);
    }
  };

  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="flex items-center self-center text-2xl">
          <span className="flex items-center gap-2 self-center">
            <span className="flex size-12 items-center justify-center">
              <FastSchemaLogoIcon />
            </span>
            <span className="font-semibold">FastSchema</span>
          </span>
        </h1>
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Setup FastSchema</CardTitle>
            <CardDescription>
              Create the administrator account to finish setting up your
              application.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SubmitForm<typeof setupFormSchema>
              formSchema={setupFormSchema}
              validationMethod="onChange"
              manualSubmitter={true}
              onSubmit={onSubmit}
              defaultValues={{
                token,
                username: "",
                email: "",
                password: "",
              }}
              render={(form) => {
                return (
                  <FieldGroup>
                    <form.Field
                      name="username"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>
                              Username
                            </FieldLabel>
                            <Input
                              id={field.name}
                              name={field.name}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              aria-invalid={isInvalid}
                              placeholder="Admin username"
                              autoComplete="off"
                            />
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />

                    <form.Field
                      name="email"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                            <Input
                              id={field.name}
                              name={field.name}
                              type="email"
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              aria-invalid={isInvalid}
                              placeholder="email@domain.ltd"
                              autoComplete="off"
                            />
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />

                    <form.Field
                      name="password"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>
                              Password
                            </FieldLabel>
                            <Input
                              id={field.name}
                              name={field.name}
                              type="password"
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              aria-invalid={isInvalid}
                              placeholder="••••••••"
                              autoComplete="off"
                            />
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />

                    <form.Subscribe
                      selector={(state) => [
                        state.canSubmit,
                        state.isSubmitting,
                      ]}
                      children={([canSubmit, isSubmitting]) => (
                        <Field>
                          <SubmitButton
                            text="Setup"
                            disabled={!canSubmit || isSubmitting}
                            loadingText="Setting up..."
                            isSubmitting={isSubmitting}
                          />
                        </Field>
                      )}
                    />
                  </FieldGroup>
                );
              }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export const setupLazyRoute = createLazyRoute("/setup")({
  component: SetupPage,
});
