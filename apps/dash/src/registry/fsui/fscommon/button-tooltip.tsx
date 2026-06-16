
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import type { ComponentProps } from "react";

export function ButtonTooltip({
  disabled,
  children,
  tooltip,
  disabledTooltip,
  ...props
}: ComponentProps<typeof Button> & {
  tooltip: string;
  disabledTooltip?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        asChild
        className="cursor-not-allowed"
      >
        <span tabIndex={0}>
          <Button
            {...props}
            disabled={disabled}
            style={{
              pointerEvents: disabled ? "none" : "auto",
            }}
          >
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>
        <p>{disabled ? (disabledTooltip ?? tooltip) : tooltip}</p>
      </TooltipContent>
    </Tooltip>
  );
}
