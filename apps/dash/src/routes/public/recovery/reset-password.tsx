import { createLazyRoute, getRouteApi, Link } from "@tanstack/react-router";
import { FsRequestError } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";

import { Loading } from "@/components/fsui/fscommon";
import { Button } from "@/components/ui/button";

import { NewPasswordForm } from "./new-password-form";
import { RecoveryCard } from "./recovery-card";

export const ResetPassword = ({ token }: { token?: string }) => {
  const { fastschema } = useFastSchema();
  const [state, setState] = useState<"checking" | "valid" | "invalid">(
    token ? "checking" : "invalid",
  );

  // Tells about an old link before the user has chosen a password.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fastschema
      .auth()
      .recoverCheck(token)
      .then(() => "valid" as const)
      .catch((error: unknown) =>
        // The form reports the other errors, for example of the network.
        error instanceof FsRequestError && (error.status ?? 500) < 429
          ? ("invalid" as const)
          : ("valid" as const),
      )
      .then((result) => {
        if (!cancelled) setState(result);
      });
    return () => {
      cancelled = true;
    };
  }, [fastschema, token]);

  if (state === "checking") return <Loading />;

  if (!token || state === "invalid") {
    return (
      <RecoveryCard
        title="This link does not work"
        description="It was used before, it is too old, or a part of it is missing."
      >
        <Button asChild>
          <Link to="/forgot-password">Get a new link</Link>
        </Button>
      </RecoveryCard>
    );
  }

  return (
    <RecoveryCard
      title="Choose a new password"
      description="You are signed out everywhere after the change."
    >
      <NewPasswordForm token={token} />
    </RecoveryCard>
  );
};

const ResetPasswordPage = () => {
  const { token } = getRouteApi("/reset-password").useSearch();
  return <ResetPassword token={token} />;
};

export const resetPasswordLazyRoute = createLazyRoute("/reset-password")({
  component: ResetPasswordPage,
});
