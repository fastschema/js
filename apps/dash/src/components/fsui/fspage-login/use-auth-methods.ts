import { useEffect, useState } from "react";
import { useFastSchema } from "fastschema/react";

export interface AuthMethods {
  providers: string[];
  // The names of the providers that have their own, such as those with OpenID
  // Connect. Undefined if there are none and for older servers.
  provider_labels?: Record<string, string>;
  // Whether the username/password form should be shown. When false, the login
  // screen renders social buttons only (federated-only mode).
  local: boolean;
  otp: boolean;
  // How a forgotten password can be replaced. Empty if the server cannot do it,
  // undefined for older servers.
  recovery?: "link" | "otp" | "";
}

export interface UseAuthMethodsResult {
  methods: AuthMethods | null;
  loading: boolean;
  error: Error | null;
}

// Fetches /auth/methods on mount and returns the enabled auth providers and
// whether OTP is enabled. Used by the login shell to drive dynamic rendering.
export function useAuthMethods(): UseAuthMethodsResult {
  const { fastschema } = useFastSchema();
  const [methods, setMethods] = useState<AuthMethods | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    fastschema
      .request()
      .get<AuthMethods>("/auth/methods")
      .then((data) => {
        if (!cancelled) {
          setMethods(data);
        }
      })
      .catch((error_: unknown) => {
        if (!cancelled) {
          setError(error_ instanceof Error ? error_ : new Error(String(error_)));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  // fastschema instance is stable for the lifetime of the provider
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { methods, loading, error };
}
