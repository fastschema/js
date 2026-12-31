import { useFastSchema } from "fastschema/react";

import { Button } from "@/components/ui/button";

import { buildSocialUrl } from "./cli-login-client";

export interface LoginSocialButtonsProps {
  // All provider names returned by /auth/methods (including "local").
  // "local" is filtered out here; only social providers render buttons.
  providers: string[];
  // Names to show instead of the ones in providers.
  labels?: Record<string, string>;
  // When set, social navigation forwards the carrier as ?cli=<carrier> so
  // the server callback delivers the credential to the loopback listener.
  // When absent, navigates with ?web=1; the callback redirects back to the dash
  // with a one-time code that the dash exchanges for the token.
  cliCarrier?: string;
  // Override the API base URL for social navigation.
  // Falls back to fastschema.request().baseApiUrl() when omitted.
  apiBaseUrl?: string;
}

// Renders one button per social (non-local) provider.
// Clicking navigates the full browser window to the provider's auth URL;
// the server handles the OAuth flow and returns control to the dash.
export function LoginSocialButtons({
  providers,
  labels,
  cliCarrier,
  apiBaseUrl,
}: LoginSocialButtonsProps) {
  const { fastschema } = useFastSchema();

  const socialProviders = providers.filter((p) => p !== "local");

  if (socialProviders.length === 0) {
    return null;
  }

  const base = apiBaseUrl ?? fastschema.request().baseApiUrl();

  const handleSocialLogin = (provider: string) => {
    window.location.href = buildSocialUrl(base, provider, cliCarrier);
  };

  return (
    <div className="flex flex-col gap-2">
      {socialProviders.map((provider) => (
        <Button
          key={provider}
          variant="outline"
          type="button"
          onClick={() => handleSocialLogin(provider)}
          className="w-full"
        >
          <span className="truncate">
            <span className="capitalize">Login with</span>{" "}
            {labels?.[provider] ?? (
              <span className="capitalize">{provider}</span>
            )}
          </span>
        </Button>
      ))}
    </div>
  );
}
