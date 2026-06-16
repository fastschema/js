import { cn } from "@/lib/utils";

import type * as React from "react";

interface FormFieldErrorProps {
  errors: string[];
  className?: string;
}

export const FormFieldError: React.FC<FormFieldErrorProps> = ({
  errors,
  className,
}) => {
  if (!errors || errors.length === 0) return null;

  return (
    <p
      className={cn(
        "text-destructive animate-in fade-in-0 slide-in-from-top-1 text-xs duration-200",
        className,
      )}
    >
      {errors.join(", ")}
    </p>
  );
};
