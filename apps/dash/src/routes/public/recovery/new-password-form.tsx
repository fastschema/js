import { useNavigate } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { toast } from "sonner";
import * as z from "zod";

import { RecoveryForm } from "./recovery-form";

const newPasswordSchema = z
  .object({
    password: z.string().min(6, "Password must be at least 6 characters"),
    password_confirmation: z.string(),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match",
    path: ["password_confirmation"],
  });

/** Sets the password with the token of the link or a verified session. */
export const NewPasswordForm = (
  proof: { token: string } | { session_id: string },
) => {
  const { fastschema } = useFastSchema();
  const navigate = useNavigate();

  return (
    <RecoveryForm
      schema={newPasswordSchema}
      fields={[
        {
          name: "password",
          label: "New password",
          type: "password",
          autoComplete: "new-password",
        },
        {
          name: "password_confirmation",
          label: "Confirm new password",
          type: "password",
          autoComplete: "new-password",
        },
      ]}
      submitText="Change password"
      loadingText="Changing..."
      onSubmit={async (values) => {
        await fastschema.auth().resetPassword({ ...proof, ...values });
        // The server ends all sessions of the user, maybe also the one here.
        if (fastschema.state().authUser) await fastschema.logout();
        toast.success("Password changed. Sign in with the new password.");
        await navigate({ to: "/login" });
      }}
    />
  );
};
