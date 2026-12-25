import { createLazyRoute, getRouteApi, Link } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";

import { SubmitButton } from "@/components/fsui/fsform/fsform";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

import { RecoveryCard } from "./recovery-card";
import { useLinkAction } from "./use-link-action";

type State = "ready" | "active" | "expired" | "sent" | "invalid";

const TEXTS: Record<State, [title: string, description: string]> = {
  ready: [
    "Activate your account",
    "This confirms that the email address belongs to you.",
  ],
  active: ["Your account is active", "You can log in now."],
  expired: [
    "This link is too old",
    "Get a new one at the email address of the account.",
  ],
  sent: ["Check your inbox", "A new link is on its way to you."],
  invalid: [
    "This link does not work",
    "It was used before, or a part of it is missing.",
  ],
};

const stateOfError = (message: string): State => {
  if (/expired/i.test(message)) return "expired";
  return /already activated/i.test(message) ? "active" : "invalid";
};

export const Activate = ({ token }: { token?: string }) => {
  const { fastschema } = useFastSchema();
  const { state, error, isPending, run } = useLinkAction<State>(
    token ? "ready" : "invalid",
    stateOfError,
  );
  const [title, description] = TEXTS[state];

  // Programs that check the links of mails open the page as well, so only the
  // button activates the account.
  const button = {
    ready: {
      text: "Activate",
      loadingText: "Activating...",
      onClick: () =>
        run(() => fastschema.auth().activate(token ?? ""), "active"),
    },
    expired: {
      text: "Send a new link",
      loadingText: "Sending...",
      onClick: () =>
        run(() => fastschema.auth().resendActivationLink(token ?? ""), "sent"),
    },
  }[state as string];

  return (
    <RecoveryCard
      title={title}
      description={description}
      showLogin={state !== "active"}
    >
      {error && <FieldError>{error}</FieldError>}
      {button && (
        <SubmitButton
          isSubmitting={isPending}
          {...button}
        />
      )}
      {state === "active" && (
        <Button asChild>
          <Link to="/login">Log in</Link>
        </Button>
      )}
    </RecoveryCard>
  );
};

const ActivatePage = () => {
  const { token } = getRouteApi("/activate").useSearch();
  return <Activate token={token} />;
};

export const activateLazyRoute = createLazyRoute("/activate")({
  component: ActivatePage,
});
