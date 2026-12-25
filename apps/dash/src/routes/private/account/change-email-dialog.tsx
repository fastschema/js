import { changeEmailDataSchema } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useState } from "react";

import { TextForm } from "@/components/text-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export const ChangeEmailDialog = () => {
  const { fastschema } = useFastSchema();
  const [sentTo, setSentTo] = useState("");

  return (
    <Dialog onOpenChange={(open) => open && setSentTo("")}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label="Change email address"
        >
          Change
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {sentTo ? "Check your inbox" : "Change email address"}
          </DialogTitle>
          <DialogDescription role="status">
            {sentTo
              ? `Open the link in the email to ${sentTo}. Your address changes after that.`
              : "You get an email with a link to confirm the new address."}
          </DialogDescription>
        </DialogHeader>
        {!sentTo && (
          <TextForm
            schema={changeEmailDataSchema}
            fields={[
              {
                name: "new_email",
                label: "New email address",
                type: "email",
                autoComplete: "email",
              },
              {
                name: "current_password",
                label: "Current password",
                type: "password",
                autoComplete: "current-password",
              },
            ]}
            submitText="Send link"
            loadingText="Sending..."
            onSubmit={async (values) => {
              await fastschema.auth().changeEmail(values);
              setSentTo(values.new_email);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
