import { Check, Minus } from "lucide-react";
import { Fragment } from "react";

/** Shows a value. A checkbox would look as if it could be changed here. */
export const BooleanCell = ({ value }: { value: boolean }) => (
  <Fragment>
    {value ? (
      <Check
        aria-hidden="true"
        className="size-4"
      />
    ) : (
      <Minus
        aria-hidden="true"
        className="text-muted-foreground size-4"
      />
    )}
    <span className="sr-only">{value ? "Yes" : "No"}</span>
  </Fragment>
);
