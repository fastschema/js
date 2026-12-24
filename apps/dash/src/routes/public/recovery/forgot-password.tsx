import { createLazyRoute } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { useState } from "react";
import * as z from "zod";

import { Loading } from "@/components/fsui/fscommon";
import { useAuthMethods } from "@/components/fsui/fspage-login/use-auth-methods";
import { Button } from "@/components/ui/button";

import { NewPasswordForm } from "./new-password-form";
import { RecoveryCard } from "./recovery-card";
import { RecoveryForm } from "./recovery-form";

const TITLE = "Forgot your password?";

const emailSchema = z.object({
  email: z.string().regex(z.regexes.email, "Enter a valid email address"),
});
const codeSchema = z.object({
  otp: z.string().min(1, "Enter the code of the email"),
});

export const ForgotPasswordPage = () => {
  const { fastschema } = useFastSchema();
  const { methods, loading } = useAuthMethods();
  const [email, setEmail] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [verified, setVerified] = useState(false);

  if (loading) return <Loading />;

  if (methods && !methods.recovery) {
    return (
      <RecoveryCard
        title={TITLE}
        description="This server cannot send you a new password. Ask an administrator to set one."
      />
    );
  }

  if (verified) {
    return (
      <RecoveryCard
        title="Choose a new password"
        description="You are signed out everywhere after the change."
      >
        <NewPasswordForm session_id={sessionId} />
      </RecoveryCard>
    );
  }

  const otherEmail = (
    <Button
      variant="link"
      className="h-auto self-center p-0"
      onClick={() => {
        setEmail("");
        setSessionId("");
      }}
    >
      Use a different email
    </Button>
  );

  // The server does not tell if the address is unknown, so the page does not
  // promise a mail.
  if (sessionId) {
    return (
      <RecoveryCard
        title="Enter the code"
        description={`If an account uses ${email}, a code is on its way to it.`}
      >
        <RecoveryForm
          key="code"
          schema={codeSchema}
          fields={[
            {
              name: "otp",
              label: "One-time code",
              autoComplete: "one-time-code",
            },
          ]}
          submitText="Continue"
          loadingText="Checking..."
          onSubmit={async ({ otp }) => {
            await fastschema
              .auth()
              .recoverCheck({ session_id: sessionId, otp: otp.trim() });
            setVerified(true);
          }}
        />
        {otherEmail}
      </RecoveryCard>
    );
  }

  if (email) {
    return (
      <RecoveryCard
        title="Check your inbox"
        description={`If an account uses ${email}, a link to choose a new password is on its way to it.`}
      >
        {otherEmail}
      </RecoveryCard>
    );
  }

  return (
    <RecoveryCard
      title={TITLE}
      description={
        methods?.recovery === "otp"
          ? "Enter the email of your account to get a code."
          : "Enter the email of your account to get a link."
      }
    >
      <RecoveryForm
        key="email"
        schema={emailSchema}
        fields={[
          {
            name: "email",
            label: "Email",
            type: "email",
            autoComplete: "email",
          },
        ]}
        submitText="Send"
        loadingText="Sending..."
        onSubmit={async (values) => {
          const recovery = await fastschema.auth().recover(values.email);
          setSessionId(recovery.session_id ?? "");
          setEmail(values.email);
        }}
      />
    </RecoveryCard>
  );
};

export const forgotPasswordLazyRoute = createLazyRoute("/forgot-password")({
  component: ForgotPasswordPage,
});
