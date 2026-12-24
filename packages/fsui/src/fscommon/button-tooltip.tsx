import {
  Children,
  type ComponentProps,
  isValidElement,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const hasText = (node: ReactNode): boolean =>
  Children.toArray(node).some(
    (child) =>
      typeof child === "string" ||
      typeof child === "number" ||
      (isValidElement<{ children?: ReactNode }>(child) &&
        hasText(child.props.children)),
  );

export function ButtonTooltip({
  disabled,
  children,
  tooltip,
  disabledTooltip,
  "aria-label": ariaLabel,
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
        {/* Only a disabled button needs the wrapper to be focusable. */}
        <span tabIndex={disabled ? 0 : undefined}>
          <Button
            {...props}
            aria-label={ariaLabel ?? (hasText(children) ? undefined : tooltip)}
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
