import { Check, Copy } from "lucide-react";
import { Children } from "react";

import { formatDate, shortenUuid, Time } from "@/components/fsui/fscommon";
import { useCopyToClipboard } from "@/components/fsui/fscommon/use-copy-to-clipboard";

import type { PKType } from "fastschema";
import type { ReactNode } from "react";

export interface PageHeaderMetaProps {
  id?: PKType;
  createdAt?: string;
  updatedAt?: string;
  children?: ReactNode;
}

/**
 * Secondary identification line under the page title: the record id, shortened
 * and copyable, followed by the record timestamps. Always one line, cut at the
 * end. It clips only sideways, because the copy button reaches out of the line.
 */
export const PageHeaderMeta = ({
  id,
  createdAt,
  updatedAt,
  children,
}: PageHeaderMetaProps) => {
  const { copyToClipboard, isCopied } = useCopyToClipboard();
  const idText = id === undefined || id === null ? "" : String(id);

  // Collected as a list so a middot only ever sits between two present items;
  // rendering the separators inline would print one for an absent timestamp.
  const parts: { key: string; node: ReactNode }[] = [];

  if (idText) {
    parts.push({
      key: "id",
      node: (
        <span className="flex items-center gap-1">
          <span
            className="font-mono"
            title={idText}
          >
            {shortenUuid(idText)}
          </span>
          <button
            type="button"
            aria-label="Copy id"
            onClick={() => copyToClipboard(idText)}
            className="hover:text-foreground -m-2 cursor-pointer p-2"
          >
            {isCopied ? (
              <Check className="size-3.5" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </button>
          <span
            aria-live="polite"
            className="sr-only"
          >
            {isCopied ? "Id copied to clipboard" : ""}
          </span>
        </span>
      ),
    });
  }

  const timestamps = [
    { key: "created", label: "Created", value: createdAt },
    { key: "updated", label: "Updated", value: updatedAt },
  ];

  for (const { key, label, value } of timestamps) {
    if (formatDate(value)) {
      parts.push({
        key,
        node: (
          <span>
            {label} <Time value={value} />
          </span>
        ),
      });
    }
  }

  // Each child is its own part, so callers get the middots between them for free.
  for (const [index, child] of Children.toArray(children).entries()) {
    parts.push({ key: `child-${index}`, node: child });
  }

  return (
    <div className="text-muted-foreground flex min-w-0 items-center gap-2 overflow-x-clip text-xs whitespace-nowrap">
      {parts.map((part, index) => (
        <span
          key={part.key}
          className="flex shrink-0 items-center gap-2 last:min-w-0 last:shrink"
        >
          {index > 0 && (
            <span
              aria-hidden="true"
              className="text-muted-foreground/50"
            >
              &middot;
            </span>
          )}
          {part.key === "id" ? (
            part.node
          ) : (
            <span className="truncate">{part.node}</span>
          )}
        </span>
      ))}
    </div>
  );
};
