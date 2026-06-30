import { useState } from "react";

import { LoginOtpRequestForm } from "./login-otp-request-form";
import { LoginOtpVerifyForm } from "./login-otp-verify-form";

export interface LoginOtpFormProps {
  cliCarrier?: string;
  onLoginSuccess?: () => void;
  onLoginError?: (error: Error) => void;
}

// Coordinates the 2-step OTP login flow.
// Step 1 (LoginOtpRequestForm): collect email -> POST /auth/otp/request -> session_id.
// Step 2 (LoginOtpVerifyForm): collect code -> verify (normal) or cli deliver (cli mode).
export function LoginOtpForm({
  cliCarrier,
  onLoginSuccess,
  onLoginError,
}: LoginOtpFormProps) {
  const [sessionId, setSessionId] = useState<string>("");
  const [sentEmail, setSentEmail] = useState<string>("");

  const isStep2 = sessionId !== "";

  if (isStep2) {
    return (
      <LoginOtpVerifyForm
        sessionId={sessionId}
        sentEmail={sentEmail}
        cliCarrier={cliCarrier}
        onBack={() => setSessionId("")}
        onLoginSuccess={onLoginSuccess}
        onLoginError={onLoginError}
      />
    );
  }

  return (
    <LoginOtpRequestForm
      onSuccess={(sid, email) => {
        setSessionId(sid);
        setSentEmail(email);
      }}
      onError={(error) => {
        // eslint-disable-next-line no-console
        console.error("OTP request error:", error);
        onLoginError?.(error);
      }}
    />
  );
}
