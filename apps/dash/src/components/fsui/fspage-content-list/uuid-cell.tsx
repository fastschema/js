import { Check, Copy } from "lucide-react";

import { getGlobalLinkComponent } from "@/components/fsui/fscommon";
import { useCopyToClipboard } from "@/components/fsui/fscommon/use-copy-to-clipboard";

import type { MouseEvent } from "react";

// Middle-truncate keeps the recognizable head and the distinguishing tail.
// A trailing ellipsis would hide the unique part of time-ordered UUIDv7, whose
// leading characters encode a shared timestamp.
export const shortenUuid = (value: string): string =>
  value.length > 12 ? `${value.slice(0, 5)}..${value.slice(-5)}` : value;

interface UuidCellProps {
  value: string;
  href: string;
}

// Renders a UUID primary key as a compact monospace link plus a hover copy
// button (UUIDs are meant to be copied, not read).
export const UuidCell = ({ value, href }: UuidCellProps) => {
  const Link = getGlobalLinkComponent();
  const { copyToClipboard, isCopied } = useCopyToClipboard();

  const onCopy = (event: MouseEvent) => {
    // Prevent the surrounding link/row navigation when copying.
    event.preventDefault();
    event.stopPropagation();
    copyToClipboard(value);
  };

  return (
    <span className="group/uuid flex items-center gap-1">
      <Link
        href={href}
        title={value}
        className="text-primary font-mono text-sm hover:underline"
      >
        {shortenUuid(value)}
      </Link>
      <button
        type="button"
        aria-label="Copy id"
        onClick={onCopy}
        className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer opacity-0 transition-opacity group-hover/uuid:opacity-100"
      >
        {isCopied ? (
          <Check className="size-3.5" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </button>
    </span>
  );
};
