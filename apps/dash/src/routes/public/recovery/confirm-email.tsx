import { createLazyRoute, getRouteApi, Link } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";

import { SubmitButton } from "@/components/fsui/fsform/fsform";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

import { RecoveryCard } from "./recovery-card";
import { useLinkAction } from "./use-link-action";

import type { User } from "fastschema";

type State = "ready" | "changed" | "expired" | "invalid";

const TEXTS: Record<State, [title: string, description: string]> = {
  ready: [
    "Confirm your new email address",
    "Your account uses this address from now on.",
  ],
  changed: [
    "Your email address has changed",
    "Use the new address the next time you log in.",
  ],
  expired: [
    "This link is too old",
    "Change the email address again on your account page.",
  ],
  invalid: [
    "This link does not work",
    "It was used before, a newer link was sent, or a part of it is missing.",
  ],
};

const stateOfError = (message: string): State | undefined => {
  if (/expired/i.test(message)) return "expired";
  return /invalid token/i.test(message) ? "invalid" : undefined;
};

export const ConfirmEmail = ({ token }: { token?: string }) => {
  const { fastschema, setAuthUser } = useFastSchema();
  const { state, error, isPending, run } = useLinkAction<State>(
    token ? "ready" : "invalid",
    stateOfError,
  );
  const [title, description] = TEXTS[state];

  const confirm = async () => {
    await fastschema.auth().confirmEmail(token ?? "");
    if (!fastschema.state().authUser) return;
    try {
      setAuthUser((await fastschema.auth().me()) as User);
    } catch {
      // The address has changed. The menu shows the old one until a reload.
    }
  };

  return (
    <RecoveryCard
      title={title}
      description={description}
      showLogin={false}
    >
      {error && <FieldError>{error}</FieldError>}
      {state === "ready" ? (
        // Programs that check the links of mails open the page as well, so only
        // the button changes the address.
        <SubmitButton
          text="Confirm"
          loadingText="Confirming..."
          isSubmitting={isPending}
          onClick={() => run(confirm, "changed")}
        />
      ) : (
        <Button asChild>
          <Link to={state === "changed" ? "/" : "/account"}>
            {state === "changed" ? "Open the dashboard" : "Go to your account"}
          </Link>
        </Button>
      )}
    </RecoveryCard>
  );
};

const ConfirmEmailPage = () => {
  const { token } = getRouteApi("/confirm-email").useSearch();
  return <ConfirmEmail token={token} />;
};

export const confirmEmailLazyRoute = createLazyRoute("/confirm-email")({
  component: ConfirmEmailPage,
});
