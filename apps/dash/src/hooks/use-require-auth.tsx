import { Navigate, useRouter } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { Fragment } from "react";

import { loginRoute } from "@/routes/public/login";

interface UseRequireAuthOptions {
  redirectTo?: string;
}

export function useRequireAuth(options?: UseRequireAuthOptions) {
  const { fastschema } = useFastSchema();
  const appState = fastschema.state();
  const href = useRouter().latestLocation.href;
  const redirectTo = options?.redirectTo ?? href;

  return {
    isAuthenticated: !!appState.authUser,
    authUser: appState.authUser,
    redirectTo,
  };
}

interface RequireAuthProps {
  children: React.ReactNode;
  redirectTo?: string;
}

export function RequireAuth({ children, redirectTo }: RequireAuthProps) {
  const { isAuthenticated, redirectTo: fallbackRedirect } = useRequireAuth({
    redirectTo,
  });

  if (!isAuthenticated) {
    return (
      <Navigate
        to={loginRoute.id}
        search={{ redirect: redirectTo ?? fallbackRedirect }}
        replace
      />
    );
  }

  return <Fragment>{children}</Fragment>;
}
