import { Loader } from "lucide-react";
import { Fragment, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const SubmitButton = ({
  isSubmitting,
  disabled,
  text,
  loadingText,
  icon,
  className,
  onClick,
}: {
  isSubmitting?: boolean;
  disabled?: boolean;
  text?: string;
  loadingText?: string;
  icon?: ReactNode;
  className?: string;
  onClick?: () => void;
}) => {
  text = text ?? "Save";
  loadingText = loadingText ?? "Saving...";
  return (
    <Button
      type="submit"
      className={cn("cursor-pointer select-none", className)}
      disabled={isSubmitting || disabled}
      onClick={onClick}
    >
      {isSubmitting ? (
        <Fragment>
          <Loader className="animate-spin" />
          <span>{loadingText}</span>
        </Fragment>
      ) : (
        <Fragment>
          {icon && <span className="mr-1">{icon}</span>}
          <span>{text}</span>
        </Fragment>
      )}
    </Button>
  );
};
