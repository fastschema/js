"use client";

import { Fragment, type ReactNode } from "react";

import {
  TooltipProvider,
  Tooltip as TooltipRoot,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";

export interface TooltipProps {
  tip?: string;
  children: ReactNode;
}

export const Tooltip = ({ tip, children }: TooltipProps) => {
  if (!tip) {
    return <Fragment>{children}</Fragment>;
  }

  return (
    <TooltipProvider>
      <TooltipRoot>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent>
          <p>{tip}</p>
        </TooltipContent>
      </TooltipRoot>
    </TooltipProvider>
  );
};
