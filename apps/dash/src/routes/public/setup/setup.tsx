import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { BrandLogo, getGlobalLinkComponent } from "@/components/fsui/fscommon";
import { SubmitButton, SubmitForm } from "@/components/fsui/fsform/fsform";
import { useAuthMethods } from "@/components/fsui/fspage-login/use-auth-methods";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { setupFormSchema, type SetupFormValues } from "./schema";

const InvalidToken = () => {
  const Link = getGlobalLinkComponent();
  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl">The setup address is not complete</h1>
      <p className="text-muted-foreground max-w-md">
        A new server writes its setup address to the log when it starts. Open
        that address to create the administrator. If the server is already set
        up, go to the login.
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

const SetupContent = () => {
  const setupApi = getRouteApi("/setup");
  const { token } = setupApi.useSearch();
  const navigate = setupApi.useNavigate();
  const { fastschema } = useFastSchema();
  const brand = fastschema.brand();
  const { methods, loading } = useAuthMethods();
  const [initializing, setInitializing] = useState(false);

  if (!token) {
    return <InvalidToken />;
  }

  const finishSetup = (success: boolean) => {
    if (!success) {
      throw new Error("Setup failed");
    }
    toast.success("Setup successful");
    navigate({ to: "/login" });
  };

  const handleError = (error: unknown) => {
    const message = (error as Error)?.message || "Setup failed";
    // eslint-disable-next-line no-console
    console.error("Setup error:", error);
    toast.error(message);
  };

  const onSubmit = async ({ value }: { value: SetupFormValues }) => {
    try {
      finishSetup(await fastschema.auth().setup(value));
    } catch (error) {
      handleError(error);
    }
  };

  // Local login disabled: no password root is created. Seed the roles and let
  // the admin sign in via a configured email through their identity provider.
  const localDisabled = methods?.local === false;

  const onInitialize = async () => {
    setInitializing(true);
    try {
      finishSetup(
        await fastschema.auth().setup({
          token,
          username: "",
          email: "",
          password: "",
        }),
      );
    } catch (error) {
      handleError(error);
    } finally {
      setInitializing(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-muted flex min-h-svh items-center justify-center p-6">
        <Loader2 className="text-muted-foreground size-6 animate-spin" />
      </div>
    );
  }

  if (localDisabled) {
    return (
      <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <h1 className="flex items-center self-center text-2xl">
            <span className="flex items-center gap-2 self-center">
              <span className="flex size-12 items-center justify-center">
                <BrandLogo logo={brand.logo} />
              </span>
              <span className="font-semibold">{brand.name}</span>
            </span>
          </h1>
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-xl">Setup {brand.name}</CardTitle>
              <CardDescription>
                Local login is disabled. Initialize the application, then sign
                in with a configured admin email through your identity provider
                to gain administrator access.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full"
                onClick={onInitialize}
                disabled={initializing}
              >
                {initializing ? "Initializing..." : "Initialize"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="flex items-center self-center text-2xl">
          <span className="flex items-center gap-2 self-center">
            <span className="flex size-12 items-center justify-center">
              <BrandLogo logo={brand.logo} />
            </span>
            <span className="font-semibold">{brand.name}</span>
          </span>
        </h1>
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Setup {brand.name}</CardTitle>
            <CardDescription>
              Create the administrator account to finish setting up your
              application. This works only once for a server.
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

export const SetupPage = () => {
  const { fastschema } = useFastSchema();
  return (
    <main>
      <title>{`Setup - ${fastschema.brand().name}`}</title>
      <SetupContent />
    </main>
  );
};

export const setupLazyRoute = createLazyRoute("/setup")({
  component: SetupPage,
});
