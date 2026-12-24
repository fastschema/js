import { createLazyRoute, getRouteApi, Link } from "@tanstack/react-router";
import { FsRequestError } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useState } from "react";

import { SubmitButton } from "@/components/fsui/fsform/fsform";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

import { RecoveryCard } from "./recovery-card";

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

/** The page after an error of the server, if another page helps. */
const stateOfError = (error: unknown): State | undefined => {
  if (!(error instanceof FsRequestError) || error.status !== 400) return;
  if (/expired/i.test(error.message)) return "expired";
  return /already activated/i.test(error.message) ? "active" : "invalid";
};

export const Activate = ({ token }: { token?: string }) => {
  const { fastschema } = useFastSchema();
  const [state, setState] = useState<State>(token ? "ready" : "invalid");
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);
  const [title, description] = TEXTS[state];

  const run = async (request: () => Promise<unknown>, done: State) => {
    setError(undefined);
    setIsPending(true);
    try {
      await request();
      setState(done);
    } catch (error_) {
      const next = stateOfError(error_);
      if (next) setState(next);
      else setError((error_ as Error).message);
    } finally {
      setIsPending(false);
    }
  };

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
