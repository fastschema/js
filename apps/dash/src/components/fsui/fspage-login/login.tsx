import {
  Fragment,
  useEffect,
  type ComponentProps,
  type ReactNode,
} from "react";
import { useFastSchema } from "fastschema/react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldDescription, FieldSeparator } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import {
  BrandLogo,
  Loading,
  getGlobalLinkComponent,
} from "@/components/fsui/fscommon";

import { loadDashboard } from "./load-dashboard";
import { useAuthMethods } from "./use-auth-methods";
import { LoginLocalForm } from "./login-local-form";
import { LoginSocialButtons } from "./login-social-buttons";
import { LoginOtpForm } from "./login-otp-form";

import type { User } from "fastschema";

export const LoginPage = ({
  cli,
  apiBaseUrl,
  links,
  className,
  header,
  onRendered,
  onLoginSuccess,
  onLoginError,
  ...props
}: ComponentProps<"div"> & {
  // When set, activates CLI mode: the credential is delivered to the loopback
  // listener (carried by <cli>) and never stored in this browser.
  cli?: string;
  // Override for the API base URL used in social login navigation.
  // Defaults to fastschema.request().baseApiUrl() when omitted.
  apiBaseUrl?: string;
  links?: {
    passwordReset?: string;
    signUp?: string;
    termsOfService?: string;
    privacyPolicy?: string;
  };
  header?: ReactNode;
  onRendered?: ({ authUser }: { authUser?: User }) => void;
  onLoginSuccess?: () => void;
  onLoginError?: (error: Error) => void;
}) => {
  const Link = getGlobalLinkComponent();
  const { fastschema, setAuthUser } = useFastSchema();
  const authUser = fastschema.state().authUser;
  const brand = fastschema.brand();
  const { methods, loading } = useAuthMethods();

  // Web social callback: the server redirects here with a one-time code in the
  // URL fragment. Exchange it for the token (stored by the SDK auth store, so
  // the storage mechanism stays the SDK's concern) and continue.
  useEffect(() => {
    const match = /[#&]code=([^&]+)/.exec(window.location.hash);
    if (!match) return;
    const code = decodeURIComponent(match[1]);
    // Drop the code from the URL so it is not left in history.
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
    fastschema
      .auth()
      .exchange(code)
      .then(async (authData) => {
        if (authData?.user) setAuthUser(authData.user);
        await loadDashboard(fastschema);
        onLoginSuccess?.();
      })
      .catch((error: unknown) => {
        onLoginError?.(
          error instanceof Error ? error : new Error(String(error)),
        );
      });
    // Run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  header = header || (
    <h1 className="flex items-center self-center text-2xl">
      <Link
        href="/"
        className="flex items-center gap-2 self-center"
      >
        <span className="flex size-12 items-center justify-center">
          <BrandLogo logo={brand.logo} />
        </span>
        <span className="font-semibold">{brand.name}</span>
      </Link>
    </h1>
  );

  useEffect(() => {
    onRendered?.({ authUser });
  }, [authUser, onRendered]);

  const socialProviders = methods?.providers ?? [];
  // Show the password form unless the server explicitly disables local login
  // (undefined = older server; default to showing it).
  const showLocal = methods?.local !== false;

  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        {header}
        <div
          className={cn("flex flex-col gap-6", className)}
          {...props}
        >
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-xl">
                {cli ? `Sign in to the ${brand.name} CLI` : "Welcome back"}
              </CardTitle>
              <CardDescription>
                {cli
                  ? "This gives a program on your computer access to your account. Continue only if you started this login in your terminal."
                  : "Log in to your account to continue"}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {loading ? (
                <Loading />
              ) : (
                <Fragment>
                  {showLocal && (
                    <LoginLocalForm
                      cliCarrier={cli}
                      links={
                        methods?.recovery === ""
                          ? { ...links, passwordReset: undefined }
                          : links
                      }
                      onLoginSuccess={onLoginSuccess}
                      onLoginError={onLoginError}
                    />
                  )}

                  {socialProviders.some((p) => p !== "local") && (
                    <Fragment>
                      {showLocal && (
                        <FieldSeparator className="my-2">
                          Or continue with
                        </FieldSeparator>
                      )}
                      <LoginSocialButtons
                        providers={socialProviders}
                        labels={methods?.provider_labels}
                        cliCarrier={cli}
                        apiBaseUrl={apiBaseUrl}
                      />
                    </Fragment>
                  )}

                  {methods?.otp && (
                    <Fragment>
                      <FieldSeparator className="my-2">
                        Or use one-time password
                      </FieldSeparator>
                      <LoginOtpForm
                        cliCarrier={cli}
                        onLoginSuccess={onLoginSuccess}
                        onLoginError={onLoginError}
                      />
                    </Fragment>
                  )}
                </Fragment>
              )}
            </CardContent>
          </Card>

          {(links?.termsOfService || links?.privacyPolicy) && (
            <FieldDescription className="px-6 text-center">
              By clicking continue, you agree to our{" "}
              {links?.termsOfService && (
                <Link href={links.termsOfService}>Terms of Service</Link>
              )}
              {links?.termsOfService && links?.privacyPolicy && " and "}
              {links?.privacyPolicy && (
                <Link href={links.privacyPolicy}>Privacy Policy</Link>
              )}
              .
            </FieldDescription>
          )}
        </div>
      </div>
    </div>
  );
};
