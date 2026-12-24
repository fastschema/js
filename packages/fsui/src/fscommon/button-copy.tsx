import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useCopyToClipboard } from "./use-copy-to-clipboard";

import type { ComponentProps } from "react";

export function ButtonCopy({
  content,
  children,
  ...props
}: ComponentProps<typeof Button> & { content: string }) {
  const { copyToClipboard, isCopied } = useCopyToClipboard();

  return (
    <Button
      aria-label={children ? undefined : isCopied ? "Copied" : "Copy"}
      {...props}
      onClick={() => copyToClipboard(content)}
    >
      {isCopied ? <Check /> : <Copy />}
      {children}
    </Button>
  );
}
