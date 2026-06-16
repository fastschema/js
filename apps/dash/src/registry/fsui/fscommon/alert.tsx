import { CircleAlert } from "lucide-react";
import { Fragment } from "react";

import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

export interface ErrorProps {
  title?: string;
  description?: string;
  error?: Error;
}

export const AlertError = (props: ErrorProps) => {
  const { title, description, error } = props;
  return (
    <Fragment>
      <div>
        <Alert variant="destructive">
          <CircleAlert
            size={16}
            className="mr-2"
          />
          <AlertTitle>{title ?? "Error"}</AlertTitle>
          {(error?.message || description) && (
            <AlertDescription>{error?.message || description}</AlertDescription>
          )}
        </Alert>
      </div>
    </Fragment>
  );
};
